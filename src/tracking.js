
const { InstanceStatus } = require('@companion-module/base')

const API = require('./api')

//get_config.cgi needs at least one key, and one unknown key fails the whole request
//with HTTP 400 / E4_120. These are the settings the module reads that are in the
//documented setting list (Auto Tracking Protocol Specifications v1.02, Table 3-4).
const TRACKING_CONFIG_KEYS = [
	'trackingEnable',
	'zoomControlEnable',
	'targetSizeLevel',
	'autoZoomEnable',
	'targetSelection',
	'sensitivity',
	'targetPosition',
	'trackingDisableAreaEnable',
];

//Settings the module reads that Table 3-4 leaves out. The app supports them (they
//appear in get_capability and validate_config), but they are asked for separately so
//that an app version that rejects one can't take the documented keys down too.
const TRACKING_CONFIG_EXTRA_KEYS = [
	'tiltFixed',
	'recoveryControl',
	'recoveryControlTime',
	'trackingRestartEnable',
	'trackingStartTime',
	'visibilityLimitEnable',
	'visibilityLimitUpper',
	'visibilityLimitLeft',
	'visibilityLimitRight',
	'visibilityLimitLower',
];

//Returns the setting values from a get_config.cgi response, or undefined if the app
//didn't report success
function parseTrackingConfig(result) {
	if (!result || !result.response || !result.response.data || typeof result.response.data !== 'object') {
		return undefined;
	}

	let { status_code, description, ...settings } = result.response.data;

	if (!String(status_code).startsWith('G0_')) {
		return undefined;
	}

	return settings;
}

//What to log for a failed tracking request: the app's own status_code and description
//when it answered with one (e.g. E4_003 when the app isn't started), else the fallback
function trackingErrorText(result, fallback) {
	let errorResponse = result && result.errorResponse;
	let data = errorResponse && errorResponse.data;

	if (data && typeof data === 'object' && data.status_code) {
		return `${data.status_code} ${data.description} (HTTP ${errorResponse.status})`;
	}

	return fallback;
}

const NO_RESPONSE = 'No response received from server. Is the Camera Online? Are you running the Auto Tracking Add-On?';

module.exports = {
	initTrackingPolling() {
		const self = this;
		self.stopTrackingPolling();
		if (!self.config.enableTracking) return;
		const generation = self.trackingPollGeneration;
		const poll = async () => {
			if (generation !== self.trackingPollGeneration) return;
			try {
				// Do not overlap cycles; status is independent of config.
				await self.getCameraTrackingInformation();
				if (generation !== self.trackingPollGeneration) return;
				await self.getCameraTrackingConfig();
			} finally {
				if (generation === self.trackingPollGeneration) {
					self.pollTrackingTimer = setTimeout(poll, Math.max(500, Number(self.config.trackingInterval) || 1000));
				}
			}
		};
		self.pollTrackingTimer = setTimeout(poll, 0);
	},

	stopTrackingPolling() {
		clearTimeout(this.pollTrackingTimer);
		delete this.pollTrackingTimer;
		this.trackingPollGeneration = (this.trackingPollGeneration || 0) + 1;
	},

	async sendTrackingRequest(cmd) {
		let self = this;

		if (self.config.trackingAddonUrl == undefined || self.config.trackingAddonUrl == '') {
			self.config.trackingAddonUrl = '/cgi-addon/Auto_Tracking_RA-AT001/app_ctrl/';
		}

		//Reuse one connection so its auth challenge carries over between polls,
		//rebuilding it only when the settings it was made from change
		let trackingApiKey = [self.config.host, self.config.httpPort, self.config.trackingAddonUrl, self.config.username, self.config.password].join('|');

		if (self.trackingApi === undefined || self.trackingApiKey !== trackingApiKey) {
			self.trackingApi = new API(self.config, self.config.trackingAddonUrl);
			self.trackingApiKey = trackingApiKey;
		}

		// Serialize all requests sharing a digest nonce, including ON/OFF.
		const api = self.trackingApi;
		const work = (self.trackingQueue || Promise.resolve()).catch(() => {}).then(() => api.sendRequest(cmd));
		self.trackingQueue = work;
		return await work;
	},

	trackingUnauthorized() {
		let self = this;

		if (!self.errorTrackingCount) {
			self.log('error', 'The camera rejected the login for the Auto Tracking Add-On. Check the username and password in the connection config, or enable guest access on the camera.');
			self.updateStatus(InstanceStatus.AuthenticationFailure)
		}

		self.errorTrackingCount++;
	},

	async getCameraTrackingConfig() {
		const self = this;
		const generation = self.trackingPollGeneration;
		const result = await self.sendTrackingRequest(`get_config.cgi?keys=${TRACKING_CONFIG_KEYS.join(',')}`);
		if (generation !== self.trackingPollGeneration) return;
		let config = parseTrackingConfig(result);
		// Older/Lite add-ons can reject a key in the batch. This must not
		// suppress the only setting the on/off indicator actually needs.
		if (!config || config.trackingEnable === undefined) {
			const single = await self.sendTrackingRequest('get_config.cgi?keys=trackingEnable');
			if (generation !== self.trackingPollGeneration) return;
			const fallback = parseTrackingConfig(single);
			if (fallback) config = Object.assign({}, config, fallback);
		}
		const extraResult = await self.sendTrackingRequest(`get_config.cgi?keys=${TRACKING_CONFIG_EXTRA_KEYS.join(',')}`);
		if (generation !== self.trackingPollGeneration) return;
		const updated = Object.assign({}, self.data.trackingConfig, parseTrackingConfig(extraResult) || {}, config || {});
		if (!config || ![0, 1, '0', '1'].includes(config.trackingEnable)) {
			delete updated.trackingEnable;
			if (self.config.verbose) self.log('debug', `Error Getting Tracking Config Data: ${trackingErrorText(result, NO_RESPONSE)}`);
		}
		self.data.trackingConfig = updated;
		self.checkVariables();
		self.checkFeedbacks();
	},

	async getCameraTrackingInformation() {
		const self = this;
		const generation = self.trackingPollGeneration;
		const result = await self.sendTrackingRequest('track_info.cgi');
		if (generation !== self.trackingPollGeneration) return;
		const data = result?.response?.data;
		const status = data?.tracking_info?.track_status;
		if (status !== undefined && [0,1,2,3,4,5,'0','1','2','3','4','5'].includes(status)) {
			self.data.trackingInformation = data;
		} else {
			// Never leave a stale green tracking indication after status is lost.
			self.data.trackingInformation = {};
			if (self.config.verbose) self.log('debug', `Error Getting Tracking Information Data: ${trackingErrorText(result, NO_RESPONSE)}`);
		}
		self.checkVariables();
		self.checkFeedbacks();
	},

	async sendTrackingCommand(base, cmd) {
		let self = this;

		let command = `${base}?${cmd}`;

		let result = await self.sendTrackingRequest(command);

		//do something with data
		try {
			if (result && result.response && result.response.data) {
				let data = result.response.data;

				try {
					//A restricted change still comes back as HTTP 200, but as G0_101: the setting
					//was left unchanged or rounded to another value. Not verbose-only, otherwise
					//the button looks like it worked.
					if (typeof data === 'object' && data.status_code && data.status_code !== 'G0_100') {
						self.log('warn', `Auto Tracking app limited ${cmd} (left unchanged or rounded): ${data.status_code} ${data.description}`);
					}
				}
				catch(error) {
					if (self.config.verbose) {
						self.log('error', `Error Getting Data: ${error}`);
					}
					//self.updateStatus(InstanceStatus.Error)
				}
			}
			else if (result && result.unauthorized === true) {
				self.trackingUnauthorized()
			}
			else {
				if (!self.errorTrackingCount) {
					if (self.config.verbose) {
						self.log('error', `Error Sending Tracking Command: ${trackingErrorText(result, NO_RESPONSE)}`);
					}
					//self.updateStatus(InstanceStatus.ConnectionFailure)
				}



				self.errorTrackingCount++;
			}
		}
		catch(error) {
			if (self.config.verbose) {
				self.log('error', `Error Sending Tracking Command: ${error}`);
			}
			//self.updateStatus(InstanceStatus.Error)

		}
	}
}
