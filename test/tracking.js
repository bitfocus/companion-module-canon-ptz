//Tests for the get_config.cgi poll in tracking.getCameraTrackingConfig.
//
//The Auto Tracking app needs at least one keys= value on get_config.cgi and fails
//the whole request if any key is unknown, so the documented keys and the extra
//ones go out as separate requests. This drives the real function with the HTTP
//layer stubbed out.
//
//Run with: npm test

const tracking = require('../src/tracking')
const feedbacks = require('../src/feedbacks')
const cameraState = require('../src/state')
const utils = require('../src/utils')
const API = require('../src/api')

let failures = []

function check(name, condition) {
	if (!condition) {
		failures.push(name)
	}
}

//responder(cmd) returns what sendTrackingRequest would: { status, response }
function makeInstance(responder) {
	const self = {
		config: { verbose: false, continuePolling: true },
		data: { trackingConfig: {} },
		requests: [],
		statuses: [],
		pollStopped: false,

		sendTrackingRequest(cmd) {
			this.requests.push(cmd)
			return Promise.resolve(responder(cmd))
		},
		updateStatus(s) { this.statuses.push(s) },
		log() {},
		checkVariables() {},
		checkFeedbacks() {},
		stopTrackingPolling() { this.pollStopped = true },
	}

	self.getCameraTrackingConfig = tracking.getCameraTrackingConfig
	return self
}

function ok(data) {
	return { status: 'ok', response: { data } }
}

function keysOf(cmd) {
	const match = cmd.match(/^get_config\.cgi\?keys=(.+)$/)
	return match ? match[1].split(',') : []
}

const EXTRA = ['tiltFixed', 'recoveryControl', 'visibilityLimitLower']

async function run() {
	//Both requests succeed: values from both end up in trackingConfig
	{
		const self = makeInstance((cmd) => {
			const keys = keysOf(cmd)
			if (keys.includes('tiltFixed')) {
				return ok({ tiltFixed: '1', recoveryControl: '0', status_code: 'G0_100', description: 'Success' })
			}
			return ok({ trackingEnable: '1', targetSelection: '0', status_code: 'G0_100', description: 'Success' })
		})
		await self.getCameraTrackingConfig()

		check('sends two requests', self.requests.length === 2)
		check('every request has keys=', self.requests.every((cmd) => keysOf(cmd).length > 0))
		const documented = self.requests.find((cmd) => keysOf(cmd).includes('trackingEnable'))
		check('documented request has no extra keys', documented && !EXTRA.some((k) => keysOf(documented).includes(k)))
		check('merges documented keys', self.data.trackingConfig.trackingEnable === '1')
		check('merges extra keys', self.data.trackingConfig.tiltFixed === '1')
		check('drops status_code', self.data.trackingConfig.status_code === undefined)
	}

	//Extra request rejected with HTTP 400: documented keys still stored, polling continues
	{
		const self = makeInstance((cmd) => {
			if (keysOf(cmd).includes('tiltFixed')) {
				return { status: 'failed' }
			}
			return ok({ trackingEnable: '0', status_code: 'G0_100', description: 'Success' })
		})
		self.config.continuePolling = false
		self.data.trackingConfig = { tiltFixed: '1' }
		await self.getCameraTrackingConfig()

		check('extra failure keeps documented keys', self.data.trackingConfig.trackingEnable === '0')
		check('extra failure keeps previous extra values', self.data.trackingConfig.tiltFixed === '1')
		check('extra failure does not stop polling', self.pollStopped === false)
	}

	//Documented request answered with an error status_code: nothing stored
	{
		const self = makeInstance(() => ok({ status_code: 'E4_120', description: 'Invalid Parameter' }))
		await self.getCameraTrackingConfig()

		check('error status_code stores nothing', Object.keys(self.data.trackingConfig).length === 0)
		check('error status_code does not set status', self.statuses.length === 0)
	}

	//App not started (HTTP 409): the log carries the app's own error, not "No response"
	{
		const self = makeInstance(() => ({
			status: 'failed',
			errorResponse: { status: 409, data: { status_code: 'E4_003', description: 'The application must be started.' } },
		}))
		self.config.verbose = true
		self.logs = []
		self.log = (level, msg) => self.logs.push(msg)
		await self.getCameraTrackingConfig()

		check('app error is logged', self.logs.some((msg) => msg.includes('E4_003 The application must be started. (HTTP 409)')))
		check('app error does not say no response', !self.logs.some((msg) => msg.includes('No response')))
	}

	//No reply at all: still the generic message
	{
		const self = makeInstance(() => ({ status: 'failed' }))
		self.config.verbose = true
		self.logs = []
		self.log = (level, msg) => self.logs.push(msg)
		await self.getCameraTrackingConfig()

		check('no reply logs no response', self.logs.some((msg) => msg.includes('No response received from server')))
	}

	//update_config limited by the app (HTTP 200, G0_101): warns even without verbose
	{
		const self = makeInstance(() => ok({ status_code: 'G0_101', description: 'Parameter range is limited' }))
		self.logs = []
		self.log = (level, msg) => self.logs.push(`${level} ${msg}`)
		await tracking.sendTrackingCommand.call(self, 'update_config.cgi', 'sensitivity=10')

		check('limited change warns', self.logs.some((msg) => msg.startsWith('warn') && msg.includes('sensitivity=10') && msg.includes('G0_101 Parameter range is limited')))
	}

	//update_config applied (G0_100): nothing logged
	{
		const self = makeInstance(() => ok({ status_code: 'G0_100', description: 'Success' }))
		self.logs = []
		self.log = (level, msg) => self.logs.push(`${level} ${msg}`)
		await tracking.sendTrackingCommand.call(self, 'update_config.cgi', 'sensitivity=9')

		check('applied change logs nothing', self.logs.length === 0)
	}

	// The Lite add-on can reject a batched key but still provide trackingEnable.
	{
		const self = makeInstance((cmd) => cmd === 'get_config.cgi?keys=trackingEnable'
			? ok({ status_code: 'G0_100', trackingEnable: 1 })
			: { status: 'failed' })
		self.config.continuePolling = false
		await self.getCameraTrackingConfig()
		check('single-key fallback works', self.data.trackingConfig.trackingEnable === 1)
		check('batch failure does not halt polling', !self.pollStopped)
	}

	// All live tracking codes remain available even if configuration data fails.
	// Also ensure numeric 0 is recognized as off, and a dropped status does not
	// leave a stale tracking indication.
	for (const model of ['Canon CR-N300', 'Canon CR-N500']) {
		const self = {
			config: { model, enableTracking: true, verbose: false, continuePolling: false },
			data: cameraState.defaultData(),
			...cameraState.defaultIndexes(),
			...feedbacks, ...utils, ...tracking,
			setFeedbackDefinitions(d) { this.definitions = d },
			checkVariables() {}, checkFeedbacks() {}, log() {}
		}
		self.initFeedbacks()
		for (let status = 0; status <= 5; status++) {
			self.sendTrackingRequest = async (cmd) => cmd === 'track_info.cgi'
				? ok({ tracking_info: { track_status: status } })
				: { status: 'failed' }
			await self.getCameraTrackingConfig()
			await self.getCameraTrackingInformation()
			for (let option = 0; option <= 5; option++) {
				check(`${model}: ${status} matches only ${option}`,
					self.definitions.tracking_status.callback({ options: { option: String(option) } }) === (option === status))
			}
		}
		self.sendTrackingRequest = async () => ({ status: 'failed' })
		await self.getCameraTrackingInformation()
		check(`${model}: failed read clears stale status`, !self.definitions.tracking_status.callback({ options: { option: '5' } }))
		self.sendTrackingRequest = async () => ok({ tracking_info: { track_status: 3 } })
		await self.getCameraTrackingInformation()
		check(`${model}: status recovers`, self.definitions.tracking_status.callback({ options: { option: '3' } }))
		self.data.trackingConfig.trackingEnable = 0
		check(`${model}: numeric zero means off`, self.definitions.tracking_autotracking.callback({ options: { option: '0' } }))
	}

	// Polls and actions using one Digest client must never overlap.
	{
		const self = { ...tracking, config: { host: 'localhost', httpPort: 80, trackingAddonUrl: '/test/', username: '', password: '' } }
		self.trackingApiKey = ['localhost',80,'/test/','',''].join('|')
		let active = 0, maxActive = 0, order = []
		self.trackingApi = { async sendRequest(cmd) {
			active++; maxActive = Math.max(active, maxActive); order.push(cmd)
			await new Promise((resolve) => setTimeout(resolve, 10))
			active--
			return ok({})
		} }
		await Promise.all(['track_info.cgi','get_config.cgi?keys=trackingEnable','update_config.cgi?trackingEnable=1'].map((cmd) => self.sendTrackingRequest(cmd)))
		check('digest requests serialized', maxActive === 1)
		check('command order preserved', order[2] === 'update_config.cgi?trackingEnable=1')
		const api = new API({ host: 'localhost', httpPort: 80, username: 'test', password: 'test' })
		api.challenge = { scheme: 'Digest', params: { realm: 'test', nonce: 'test', qop: 'auth' } }
		api.nonceCount = 9
		check('digest nonce count is hexadecimal', api.digestHeader('GET','/test').includes('nc=0000000a'))
	}

	if (failures.length > 0) {
		console.error(`get_config: ${failures.length} check(s) failed:`)
		for (const f of failures) {
			console.error(`  - ${f}`)
		}
		process.exit(1)
	}

	console.log('get_config: all checks passed')
}

run()
