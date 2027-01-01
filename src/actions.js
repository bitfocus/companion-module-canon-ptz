const { InstanceStatus } = require('@companion-module/base')

var { MODELS, SERIES_SPECS } = require('./models.js')
const c = require('./choices.js')

const API = require('./api.js')

module.exports = {

	async sendPTZ(command, str) {
		let self = this;

		try {
			if (str !== undefined) {
				const connection = new API(self.config)

				let cmd = `${command}${str}`

				if (self.config.verbose) {
					self.log('debug', `Sending command: ${cmd}`);
				}

				const result = await connection.sendRequest(cmd)

				self.processResult(result);
			}
		} catch (error) {
			let errorText = String(error);

			if (errorText.match('ECONNREFUSED')) {
				self.log('error', 'Unable to connect to the server.')
			}
			else if (errorText.match('ETIMEDOUT') || errorText.match('ENOTFOUND')) {
				self.log('error', 'Connection to server has timed out.')
			}
			else {
				self.log('error', `An error has occurred: ${errorText}`);
				self.updateStatus(InstanceStatus.Error, errorText);
			}
		}
	},

	initActions: function () {
		let self = this;

		let actions = {}
		let SERIES = {}
		let cmd = ''

		// Set the model and series selected, if in auto, detect what model is connected
		if (self.config.model === 'Auto') {
			self.data.model = self.data.modelDetected
		} else {
			self.data.model = self.config.model
		}

		self.data.series = self.resolveSeries(self.data.model)

		// Find the specific commands for a given series
		SERIES = self.seriesSpec(self.data.series)

		var s = SERIES.actions;

		//check if any lists need to be updated
		if (s.digitalMagnification && self.data.digitalMagnificationList !== null) {
			s.digitalMagnification.dropdown = c.CHOICES_DIGITALMAGNIFICATION_BUILD(self.data.digitalMagnificationList); //rebuild the list by running the function again
		}

		if (self.data.exposureShootingModeList !== null) {
			s.exposureShootingMode.dropdown = c.CHOICES_EXPOSURESHOOTINGMODES_BUILD(self.data.exposureShootingModeList); //rebuild the list by running the function again
		}

		if (self.data.exposureModeList !== null) {
			s.exposureMode.dropdown = c.CHOICES_EXPOSUREMODES_BUILD(self.data.exposureModeList); //rebuild the list by running the function again
		}

		if (self.data.aeBrightnessList !== null) {
			s.aeBrightness.dropdown = c.CHOICES_AEBRIGHTNESS_BUILD(self.data.aeBrightnessList); //rebuild the list by running the function again
		}

		if (self.data.aePhotometryList !== null) {
			s.aePhotometry.dropdown = c.CHOICES_AEPHOTOMETRY_BUILD(self.data.aePhotometryList); //rebuild the list by running the function again
		}

		if (self.data.aeFlickerReductList !== null) {
			s.aeFlickerReduct.dropdown = c.CHOICES_AEFLICKERREDUCT_BUILD(self.data.aeFlickerReductList); //rebuild the list by running the function again
		}

		if (self.data.shutterList !== null) {
			s.shutter.dropdown = c.CHOICES_SHUTTER_BUILD(self.data.shutterList); //rebuild the list by running the function again
		}

		if (self.data.irisList !== null) {
			s.iris.dropdown = c.CHOICES_IRIS_BUILD(self.data.irisList); //rebuild the list by running the function again
		}

		if (self.data.kelvinList !== null) {
			s.kelvin.dropdown = c.CHOICES_KELVIN_BUILD(self.data.kelvinList); //rebuild the list
		}

		if (self.data.whitebalanceModeList !== null) {
			s.whitebalanceMode.dropdown = c.CHOICES_WBMODE_BUILD(self.data.whitebalanceModeList); //rebuild the list by running the function again
		}

		// ########################
		// #### System Actions ####
		// ########################

		actions.changeModuleIP = {
			name: 'System - Change Module IP',
			options: [
				{
					type: 'textinput',
					label: 'Module IP',
					id: 'host',
					default: self.config.host,
				},
				{
					type: 'dropdown',
					label: 'Model',
					id: 'model',
					default: self.config.model,
					choices: MODELS,
				}
			],
			callback: async (action, context) => {
				let host = await context.parseVariablesInString(action.options.host);
				let model = action.options.model;

				self.config.host = host;
				self.config.model = model;
				self.log('info', 'Restarting module with new host: ' + host + ' and model: ' + model);
				self.saveConfig(self.config);
				self.configUpdated(self.config);
			}
		};

		if (s.powerState == true) {
			actions.powerOff = {
				name: 'System - Power Off',
				options: [],
				callback: async (action) => {
					cmd = 'cmd=standby'
					self.sendPTZ(self.powerCommand, cmd);
					self.data.powerState = 'standby';
					self.checkVariables();
					self.checkFeedbacks();
					self.getCameraInformation_Delayed();
				}
			}

			actions.powerOn = {
				name: 'System - Power On',
				options: [],
				callback: async (action) => {
					cmd = 'cmd=idle'
					self.sendPTZ(self.powerCommand, cmd);
					self.data.powerState = 'idle';
					self.checkVariables();
					self.checkFeedbacks();
					self.getCameraInformation_Delayed();
				}
			}

			actions.powerToggle = {
				name: 'System - Power Toggle',
				options: [],
				callback: async (action) => {
					if (self.data.powerState === 'idle') {
						cmd = 'cmd=standby';
						self.data.powerState = 'standby';
					}
					else {
						cmd = 'cmd=idle';
						self.data.powerState = 'idle';
					}
					self.sendPTZ(self.powerCommand, cmd);
					self.checkVariables();
					self.checkFeedbacks();
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.cameraName.cmd) {
			actions.cameraName = {
				name: 'Set Camera Name',
				options: [
					{
						type: 'textinput',
						label: 'Camera Name',
						id: 'name',
						default: 'Camera',
						tooltip: 'Set the name of the camera.'
					}
				],
				callback: async (action, context) => {
					let cameraName = await context.parseVariablesInString(action.options.name);
					cmd = 'c.1.name.utf8=' + cameraName;
					if (cmd !== '') {
						self.sendPTZ(self.ptzCommand, cmd)
					}
				}
			}
		}

		if (s.tallyProgram == true) {
			actions.tallyProgramOff = {
				name: 'System - Tally Off (Program)',
				options: [],
				callback: async (action) => {
					cmd = 'tally=off&tally.mode=program'
					self.sendPTZ(self.ptzCommand, cmd)
					self.data.tallyProgram = 'off';
					if (self.data.tallyPreview === 'on') {
						cmd = 'tally=on&tally.mode=preview'
						self.sendPTZ(self.ptzCommand, cmd);
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.tallyProgramOn = {
				name: 'System - Tally On (Program)',
				options: [],
				callback: async (action) => {
					cmd = 'tally=on&tally.mode=program'
					self.sendPTZ(self.ptzCommand, cmd)
					self.data.tallyProgram = 'on';
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.tallyPreview == true) {
			actions.tallyPreviewOff = {
				name: 'System - Tally Off (Preview)',
				options: [],
				callback: async (action) => {
					cmd = 'tally=off&tally.mode=preview'
					self.sendPTZ(self.ptzCommand, cmd)
					self.data.tallyPreview = 'off';
					if (self.data.tallyProgram === 'on') {
						cmd = 'tally=on&tally.mode=program'
						self.sendPTZ(self.ptzCommand, cmd);
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.tallyPreviewOn = {
				name: 'System - Tally On (Preview)',
				options: [],
				callback: async (action) => {
					cmd = 'tally=on&tally.mode=preview'
					self.sendPTZ(self.ptzCommand, cmd)
					self.data.tallyPreview = 'on';
					self.getCameraInformation_Delayed();
				}
			}

			actions.tallyToggle = {
				name: 'System - Tally Toggle',
				options: [],
				callback: async (action) => {
					if (self.data.tallyProgram === 'on') {
						cmd = 'tally=on&tally.mode=preview';
						self.data.tallyPreview = 'on';
						self.data.tallyProgram = 'off';
					}
					else {
						cmd = 'tally=on&tally.mode=program';
						self.data.tallyProgram = 'on';
						self.data.tallyPreview = 'off';
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.digitalZoom == true) {
			let digitalZoomChoices = [
				{ id: 0, label: 'Off' },
				{ id: 1, label: 'On' },
			]

			//the CR-N400/CR-N350 also offer Advanced Zoom as a zoom mode
			if (s.advancedZoom == true) {
				digitalZoomChoices.push({ id: 2, label: 'Advanced Zoom' })
			}

			actions.digitalZoom = {
				name: 'Digital Zoom On/Off',
				options: [
					{
						type: 'dropdown',
						label: 'On/Off',
						id: 'bol',
						default: 0,
						choices: digitalZoomChoices,
					},
				],
				callback: async (action) => {
					if (action.options.bol == 0) {
						cmd = 'c.1.zoom.mode=off'
						self.data.digitalZoom = 'off';
					}
					if (action.options.bol == 1) {
						cmd = 'c.1.zoom.mode=dzoom'
						self.data.digitalZoom = 'dzoom';
					}
					if (action.options.bol == 2) {
						cmd = 'c.1.zoom.mode=advanced'
						self.data.digitalZoom = 'advanced';
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.digitalMagnification && s.digitalMagnification.cmd) {
			actions.digitalMagnification = {
				name: 'Digital Magnification On/Off',
				options: [
					{
						type: 'dropdown',
						label: 'On/Off',
						id: 'bol',
						default: 0,
						choices: [
							{ id: 0, label: 'Off' },
							{ id: 1, label: 'On' },
						],
					},
				],
				callback: async (action) => {
					if (action.options.bol == 0) {
						cmd = 'c.1.zoom.mode=off'
						self.data.digitalZoom = 'off';
					}
					if (action.options.bol == 1) {
						cmd = 'c.1.zoom.mode=mag'
						self.data.digitalZoom = 'mag';
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.digitalMagnificationValue = {
				name: 'Digital Magnification Value',
				options: [
					{
						type: 'dropdown',
						label: 'Digital Magnification Value',
						id: 'val',
						default: s.digitalMagnification.dropdown[0].id,
						choices: s.digitalMagnification.dropdown
					}
				],
				callback: async (action) => {
					cmd = 'c.1.zoom.mag=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.digitalMagnificationValue = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.zoomAccel && s.zoomAccel.cmd) {
			actions.zoomAccel = {
				name: 'Lens - Soft Zoom Control',
				options: [
					{
						type: 'dropdown',
						label: 'Ramp Zoom On',
						id: 'val',
						default: s.zoomAccel.dropdown[0].id,
						choices: s.zoomAccel.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.zoomAccel.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.zoomAccel = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.imageStabilization == true) {
			// The CR-N300 and CR-N500 support both standard and powered IS.
			const poweredIS = ['CR-N300', 'CR-N500'].includes(SERIES.id)
			actions.imageStabilization = {
				name: 'Image Stabilization Mode',
				options: [
					{
						type: 'dropdown',
						label: 'Mode',
						id: 'bol',
						default: 0,
						choices: [
							{ id: 0, label: 'Off' },
							{ id: 1, label: poweredIS ? 'Standard' : 'On' },
							...(poweredIS ? [{ id: 2, label: 'Powered' }] : []),
						],
					},
				],
				callback: async (action) => {
					// Preserve the existing 0/1 option IDs and use camera readback for state.
					const mode = String(action.options.bol)
					const value = mode === '0' ? 'off' : mode === '1' ? 'on1' : mode === '2' && poweredIS ? 'on2' : null
					if (!value) return
					await self.sendPTZ(self.ptzCommand, 'c.1.is=' + value)
					self.getCameraInformation_Delayed()
				}
			}
		}

		if (s.custom == true) {
			actions.customCommand = {
				name: 'Send Custom Command',
				options: [
					{
						type: 'textinput',
						label: 'Custom Command',
						id: 'command',
						default: '',
						tooltip: 'Send a custom command. If it is not a supported command, the device may reject it.'
					}
				],
				callback: async (action, context) => {
					cmd = await context.parseVariablesInString(action.options.command);
					if (cmd !== '') {
						self.sendPTZ(self.ptzCommand, cmd)
						self.getCameraInformation_Delayed();
					}
				}
			}
		}

		// ###########################
		// #### Recording Actions ####
		// ###########################

		//f.rec on control.cgi. The camera's own answer comes back through
		//f.rec.status on the next poll; the state is set here first so a
		//toggle pressed twice in quick succession does not send "on" twice.
		if (s.recording == true) {
			const setRecording = (on) => {
				self.sendPTZ(self.ptzCommand, 'f.rec=' + (on ? 'on' : 'off'))
				self.data.recordStatus = on ? 'rec' : 'idle';
				self.checkVariables();
				self.checkFeedbacks();
				self.getCameraInformation_Delayed();
			}

			actions.recordStart = {
				name: 'Recording - Start',
				options: [],
				callback: async () => setRecording(true),
			}

			actions.recordStop = {
				name: 'Recording - Stop',
				options: [],
				callback: async () => setRecording(false),
			}

			actions.recordToggle = {
				name: 'Recording - Toggle Start/Stop',
				options: [],
				callback: async () => setRecording(self.data.recordStatus !== 'rec'),
			}
		}

		//mode.cgi. Playback itself is read-only over XC -- in media mode the
		//camera only accepts open/close/session/info/mode.cgi -- so switching
		//modes is the one part of playback Companion can drive.
		if (s.mediaMode == true) {
			actions.operatingMode = {
				name: 'System - Switch Camera/Media Mode',
				description: 'Media mode stops video output and streaming and is where recorded clips are played back. Pan/tilt, lens and image controls are refused until the camera is switched back to camera mode.',
				options: [
					{
						type: 'dropdown',
						label: 'Mode',
						id: 'mode',
						default: 'camera',
						choices: [
							{ id: 'camera', label: 'Camera Mode' },
							{ id: 'media', label: 'Media Mode (Playback)' },
						],
					},
				],
				callback: async (action) => {
					self.sendPTZ(self.modeCommand, 'cmd=' + action.options.mode)
					self.getCameraInformation_Delayed();
				}
			}
		}

		// ######################
		// #### Crop Actions ####
		// ######################

		if (s.crop == true) {
			const cropOutputs = self.cropOutputChoices()
			const cropAreas = self.cropAreaChoices()
			const cropSources = self.cropSourceChoices()

			actions.cropOutputSource = {
				name: 'Crop - Set Output Source',
				description: 'Choose whether an output shows the full picture or one of the crop areas. The camera only offers some crop areas on some outputs, depending on its output settings.',
				options: [
					{
						type: 'dropdown',
						label: 'Output',
						id: 'output',
						default: cropOutputs[cropOutputs.length - 1].id,
						choices: cropOutputs,
					},
					{
						type: 'dropdown',
						label: 'Source',
						id: 'source',
						default: 'overview',
						choices: cropSources,
					},
				],
				callback: async (action) => {
					const { output, source } = action.options;
					const known = self.data.cropOutputs[output];

					if (known && known.list.length > 0 && !known.list.includes(source)) {
						self.log('warn', `${c.cropSourceLabel(source)} is not available on ${output} with the camera's current output settings (available: ${known.list.join(', ')}).`);
						return;
					}

					self.sendPTZ(self.ptzCommand, `k.${output}.crop=${source}`)
					self.getCameraInformation_Delayed();
				}
			}

			actions.cropSetFrame = {
				name: 'Crop - Set Position/Size',
				description: 'Values are the camera\'s abstract units: center X and Y run 0-9999, width up to 10000 (the full picture). Leave a field blank to keep its current value. Height follows width.',
				options: [
					{
						type: 'dropdown',
						label: 'Crop Area',
						id: 'area',
						default: cropAreas[0].id,
						choices: cropAreas,
					},
					...c.CHOICES_CROP_FIELD.map((field) => ({
						type: 'textinput',
						label: field.label,
						id: field.id,
						default: '',
						useVariables: { local: true },
					})),
				],
				callback: async (action, context) => {
					const area = action.options.area;
					let params = [];

					for (const field of c.CHOICES_CROP_FIELD) {
						const raw = String(await context.parseVariablesInString(action.options[field.id] ?? '')).trim();

						if (raw === '') {
							continue;
						}

						const value = Number(raw);

						if (!Number.isFinite(value)) {
							self.log('warn', `Crop ${area} ${field.label}: '${raw}' is not a number.`);
							return;
						}

						const clamped = self.clampCropValue(area, field.id, value);
						params.push(`k.${area}.crop.frame.${field.id}=${clamped}`);
					}

					if (params.length > 0) {
						self.sendPTZ(self.ptzCommand, params.join('&'))
						self.getCameraInformation_Delayed();
					}
				}
			}

			actions.cropAdjust = {
				name: 'Crop - Adjust Position/Size',
				description: 'Move or resize a crop area relative to where it is now. Positive moves right/down or makes it wider (zooms out); negative moves left/up or makes it narrower (zooms in).',
				options: [
					{
						type: 'dropdown',
						label: 'Crop Area',
						id: 'area',
						default: cropAreas[0].id,
						choices: cropAreas,
					},
					{
						type: 'dropdown',
						label: 'Adjust',
						id: 'field',
						default: 'x',
						choices: c.CHOICES_CROP_FIELD,
					},
					{
						type: 'number',
						label: 'Amount',
						id: 'amount',
						default: 250,
						min: -10000,
						max: 10000,
					},
				],
				callback: async (action) => {
					const { area, field } = action.options;
					const current = (self.data.cropAreas[area] || {})[field];

					if (!Number.isInteger(current)) {
						self.log('warn', `The camera has not reported crop ${area} yet, so there is nothing to adjust from.`);
						return;
					}

					const value = self.clampCropValue(area, field, current + Number(action.options.amount));

					if (value === current) {
						return;
					}

					//step from here on the next press rather than waiting for the poll
					self.data.cropAreas[area][field] = value;
					self.sendPTZ(self.ptzCommand, `k.${area}.crop.frame.${field}=${value}`)
					self.checkVariables();
					self.getCameraInformation_Delayed();
				}
			}
		}

		// ##########################
		// #### Pan/Tilt Actions ####
		// ##########################

		if (s.panTilt == true) {
			actions.left = {
				name: 'Pan/Tilt - Pan Left',
				options: [],
				callback: async (action) => {
					cmd = 'pan=left&pan.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd);
				}
			}

			actions.right = {
				name: 'Pan/Tilt - Pan Right',
				options: [],
				callback: async (action) => {
					cmd = 'pan=right&pan.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.up = {
				name: 'Pan/Tilt - Tilt Up',
				options: [],
				callback: async (action) => {
					cmd = 'tilt=up&tilt.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.down = {
				name: 'Pan/Tilt - Tilt Down',
				options: [],
				callback: async (action) => {
					cmd = 'tilt=down&tilt.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.upLeft = {
				name: 'Pan/Tilt - Up Left',
				options: [],
				callback: async (action) => {
					cmd = 'pan=left&pan.speed.dir=' + self.ptSpeed + '&tilt=up&tilt.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.upRight = {
				name: 'Pan/Tilt - Up Right',
				options: [],
				callback: async (action) => {
					cmd = 'pan=right&pan.speed.dir=' + self.ptSpeed + '&tilt=up&tilt.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.downLeft = {
				name: 'Pan/Tilt - Down Left',
				options: [],
				callback: async (action) => {
					cmd = 'pan=left&pan.speed.dir=' + self.ptSpeed + '&tilt=down&tilt.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.downRight = {
				name: 'Pan/Tilt - Down Right',
				options: [],
				callback: async (action) => {
					cmd = 'pan=right&pan.speed.dir=' + self.ptSpeed + '&tilt=down&tilt.speed.dir=' + self.ptSpeed;
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.stop = {
				name: 'Pan/Tilt - Stop',
				options: [],
				callback: async (action) => {
					cmd = 'pan=stop&tilt=stop';
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.stopPan = {
				name: 'Pan/Tilt - Stop Pan Only',
				options: [],
				callback: async (action) => {
					cmd = 'pan=stop';
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.stopTilt = {
				name: 'Pan/Tilt - Stop Tilt Only',
				options: [],
				callback: async (action) => {
					cmd = 'tilt=stop';
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.home = {
				name: 'Pan/Tilt - Home',
				options: [],
				callback: async (action) => {
					cmd = 'pan=0&tilt=0';
					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.ptInitialization = {
				name: 'Pan/Tilt - Initialize',
				options: [],
				callback: async (action) => {
					cmd = 'cmd=platform_reset'
					self.sendPTZ(self.maintainCommand, cmd)
				}
			}
		}

		if (s.ptSpeed == true) {
			actions.ptSpeedU = {
				name: 'Pan/Tilt - Speed Up',
				options: [],
				callback: async (action) => {
					if (self.ptSpeedIndex == 0) {
						self.ptSpeedIndex = 0
					} else if (self.ptSpeedIndex > 0) {
						self.ptSpeedIndex--
					}
					self.ptSpeed = c.CHOICES_PT_SPEED[self.ptSpeedIndex].id
					self.data.panTiltSpeedValue = self.ptSpeed;
					self.getCameraInformation_Delayed();
				}
			}

			actions.ptSpeedD = {
				name: 'Pan/Tilt - Speed Down',
				options: [],
				callback: async (action) => {
					if (self.ptSpeedIndex == c.CHOICES_PT_SPEED.length) {
						self.ptSpeedIndex = c.CHOICES_PT_SPEED.length
					} else if (self.ptSpeedIndex < c.CHOICES_PT_SPEED.length) {
						self.ptSpeedIndex++
					}
					self.ptSpeed = c.CHOICES_PT_SPEED[self.ptSpeedIndex].id
					self.data.panTiltSpeedValue = self.ptSpeed;
					self.getCameraInformation_Delayed();
				}
			}

			actions.ptSpeedS = {
				name: 'Pan/Tilt - Set Speed',
				options: [
					{
						type: 'dropdown',
						label: 'Pan/Tilt Speed Setting',
						id: 'speed',
						default: 625,
						choices: c.CHOICES_PT_SPEED,
					},
				],
				callback: async (action) => {
					self.ptSpeed = action.options.speed
					var idx = -1
					for (var i = 0; i < c.CHOICES_PT_SPEED.length; ++i) {
						if (c.CHOICES_PT_SPEED[i].id == self.ptSpeed) {
							idx = i
							break
						}
					}
					if (idx > -1) {
						self.ptSpeedIndex = idx
					}
					self.ptSpeed = c.CHOICES_PT_SPEED[self.ptSpeedIndex].id
					self.data.panTiltSpeedValue = self.ptSpeed;
					self.getCameraInformation_Delayed();
				}
			}
		}

		// ######################
		// #### Lens Actions ####
		// ######################

		if (s.zoom == true) {
			actions.zoomI = {
				name: 'Lens - Zoom In',
				options: [],
				callback: async (action) => {
					cmd = 'zoom=tele&zoom.speed.dir=' + self.zSpeed
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.zoomO = {
				name: 'Lens - Zoom Out',
				options: [],
				callback: async (action) => {
					cmd = 'zoom=wide&zoom.speed.dir=' + self.zSpeed
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.zoomS = {
				name: 'Lens - Zoom Stop',
				options: [],
				callback: async (action) => {
					cmd = 'zoom=stop'
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}
		}

		if (s.zoomValue == true) {
			actions.zoomValue = {
				name: 'Lens - Set Zoom Value',
				options: [
					{
						type: 'textinput',
						label: 'Zoom Value',
						id: 'value',
						default: '',
						tooltip: 'Set a custom zoom level. If it is not within range, the device may reject it.'
					}
				],
				callback: async (action, context) => {
					let zoomValue = await context.parseVariablesInString(action.options.value);
					cmd = 'zoom=' + zoomValue;
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}
		}

		if (s.zoomSpeed == true) {
			actions.zSpeedS = {
				name: 'Lens - Set Zoom Speed',
				options: [
					{
						type: 'dropdown',
						label: 'Zoom Speed Setting',
						id: 'speed',
						default: 8,
						choices: c.CHOICES_ZOOM_SPEED(),
					},
				],
				callback: async (action) => {
					self.zSpeed = action.options.speed
					var idx = -1
					for (var i = 0; i < c.CHOICES_ZOOM_SPEED().length; ++i) {
						if (c.CHOICES_ZOOM_SPEED()[i].id == self.zSpeed) {
							idx = i
							break
						}
					}
					if (idx > -1) {
						self.zSpeedIndex = idx
					}
					self.zSpeed = c.CHOICES_ZOOM_SPEED()[self.zSpeedIndex].id
					self.data.zoomSpeed = self.zSpeed;
					self.getCameraInformation_Delayed();
				}
			}

			actions.zSpeedU = {
				name: 'Lens - Zoom Speed Up',
				options: [],
				callback: async (action) => {
					if (self.zSpeedIndex == 0) {
						self.zSpeedIndex = 0
					} else if (self.zSpeedIndex > 0) {
						self.zSpeedIndex--
					}
					self.zSpeed = c.CHOICES_ZOOM_SPEED()[self.zSpeedIndex].id
					self.data.zoomSpeed = self.zSpeed;
					self.getCameraInformation_Delayed();
				}
			}

			actions.zSpeedD = {
				name: 'Lens - Zoom Speed Down',
				options: [],
				callback: async (action) => {
					if (self.zSpeedIndex == c.CHOICES_ZOOM_SPEED().length) {
						self.zSpeedIndex = c.CHOICES_ZOOM_SPEED().length
					} else if (self.zSpeedIndex < c.CHOICES_ZOOM_SPEED().length) {
						self.zSpeedIndex++
					}
					self.zSpeed = c.CHOICES_ZOOM_SPEED()[self.zSpeedIndex].id
					self.data.zoomSpeed = self.zSpeed;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.focus == true) {
			actions.focusN = {
				name: 'Lens - Focus Near',
				options: [],
				callback: async (action) => {
					cmd = 'focus.action=near'
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.focusF = {
				name: 'Lens - Focus Far',
				options: [],
				callback: async (action) => {
					cmd = 'focus.action=far'
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}

			actions.focusS = {
				name: 'Lens - Focus Stop',
				options: [],
				callback: async (action) => {
					cmd = 'focus.action=stop'
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}
		}

		if (s.focusSpeed == true) {
			actions.fSpeedS = {
				name: 'Lens - Set Focus Speed',
				options: [
					{
						type: 'dropdown',
						label: 'Focus Speed Setting',
						id: 'speed',
						default: 1,
						choices: c.CHOICES_FOCUS_SPEED,
					},
				],
				callback: async (action) => {
					self.fSpeed = action.options.speed
					var idx = -1
					for (var i = 0; i < c.CHOICES_FOCUS_SPEED.length; ++i) {
						if (c.CHOICES_FOCUS_SPEED[i].id == self.fSpeed) {
							idx = i
							break
						}
					}
					if (idx > -1) {
						self.fSpeedIndex = idx
					}
					self.fSpeed = c.CHOICES_FOCUS_SPEED[self.fSpeedIndex].id
					self.data.focusSpeed = self.fSpeed;

					self.checkVariables();

					cmd = 'focus.speed=' + self.data.focusSpeed;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}

			actions.fSpeedU = {
				name: 'Lens - Focus Speed Up',
				options: [],
				callback: async (action) => {
					if (self.fSpeedIndex <= 0) {
						self.fSpeedIndex = 0
					} else if (self.fSpeedIndex > 0) {
						self.fSpeedIndex--
					}
					self.fSpeed = c.CHOICES_FOCUS_SPEED[self.fSpeedIndex].id
					self.data.focusSpeed = self.fSpeed;

					self.checkVariables();

					cmd = 'focus.speed=' + self.data.focusSpeed;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}

			actions.fSpeedD = {
				name: 'Lens - Focus Speed Down',
				options: [],
				callback: async (action) => {
					if (self.fSpeedIndex >= c.CHOICES_FOCUS_SPEED.length) {
						self.fSpeedIndex = c.CHOICES_FOCUS_SPEED.length - 1
					} else if (self.fSpeedIndex < c.CHOICES_FOCUS_SPEED.length - 1) {
						self.fSpeedIndex++
					}
					self.fSpeed = c.CHOICES_FOCUS_SPEED[self.fSpeedIndex].id
					self.data.focusSpeed = self.fSpeed;

					self.checkVariables();

					cmd = 'focus.speed=' + self.data.focusSpeed;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}

			actions.fSpeedToggle = {
				name: 'Lens - Focus Speed Toggle',
				options: [],
				callback: async (action) => {
					if (self.fSpeedIndex >= c.CHOICES_FOCUS_SPEED.length - 1) {
						self.fSpeedIndex = 0
					} else if (self.fSpeedIndex < c.CHOICES_FOCUS_SPEED.length - 1) {
						self.fSpeedIndex++
					}

					self.fSpeed = c.CHOICES_FOCUS_SPEED[self.fSpeedIndex].id
					self.data.focusSpeed = self.fSpeed;

					self.checkVariables();

					cmd = 'focus.speed=' + self.data.focusSpeed;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.autoFocus == true) {
			actions.focusM = {
				name: 'Lens - Focus Mode (Auto/Manual Focus)',
				options: [
					{
						type: 'dropdown',
						label: 'Auto / Manual Focus',
						id: 'bol',
						default: 0,
						choices: [
							{ id: 0, label: 'Auto Focus' },
							{ id: 1, label: 'Manual Focus' },
						],
					},
				],
				callback: async (action) => {
					if (action.options.bol == 0) {
						cmd = 'focus=auto'
						self.data.focusMode = 'auto';
					}
					if (action.options.bol == 1) {
						cmd = 'focus=manual'
						self.data.focusMode = 'manual';
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.focusToggle = {
				name: 'Lens - Toggle Focus Mode (Auto/Manual Focus)',
				options: [],
				callback: async (action) => {
					if (self.data.focusMode === 'auto') {
						self.data.focusMode = 'manual';
					}
					else {
						self.data.focusMode = 'auto';
					}
					cmd = 'focus=' + self.data.focusMode;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.oneshotAutoFocus == true) {
			actions.focusOSAF = {
				name: 'Lens - Focus - One Shot Auto Focus',
				options: [],
				callback: async (action) => {
					//one_shot is a focus *action*; 'focus' itself only takes auto/manual
					cmd = 'c.1.focus.action=one_shot'
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}
		}

		if (s.spotAutoFocus == true) {
			actions.focusSpotAF = {
				name: 'Lens - Focus - Spot (Touch) Auto Focus',
				options: [],
				callback: async (action) => {
					cmd = 'c.1.focus.action=spot'
					self.sendPTZ(self.ptzCommand, cmd)
				}
			}
		}

		// ##########################
		// #### Exposure Actions ####
		// ##########################

		if (s.exposureShootingMode.cmd) {
			actions.exposureShootingMode = {
				name: 'Exposure Shooting Mode',
				options: [
					{
						type: 'dropdown',
						label: 'Exposure Shooting Mode',
						id: 'val',
						default: s.exposureShootingMode.dropdown[0].id,
						choices: s.exposureShootingMode.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.exposureShootingMode.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);

					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.exposureMode.cmd) {
			actions.exposureM = {
				name: 'Exposure Mode',
				options: [
					{
						type: 'dropdown',
						label: 'Exposure Mode',
						id: 'val',
						default: s.exposureMode.dropdown[0].id,
						choices: s.exposureMode.dropdown
					}
				],
				callback: async (action) => {
					cmd = 'c.1.shooting=manual';
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.exposureShootingMode = 'manual';
					cmd = 'c.1.exp=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.exposureMode = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}

			actions.exposureModeToggle = {
				name: 'Exposure Mode Toggle',
				options: [],
				callback: async (action) => {
					self.exposureModeIndex = s.exposureMode.dropdown.findIndex((EXPOSUREMODE) => EXPOSUREMODE.id == self.data.exposureMode);

					if (!self.exposureModeIndex) {
						self.exposureModeIndex = 0;
					}

					if (self.exposureModeIndex >= s.exposureMode.dropdown.length - 1) {
						self.exposureModeIndex = 0;
					} else if (self.exposureModeIndex < s.exposureMode.dropdown.length) {
						self.exposureModeIndex++;
					}

					self.exposureMode = s.exposureMode.dropdown[self.exposureModeIndex].id
					self.data.exposureMode = self.exposureMode;

					if (self.data.exposureMode === 'fullauto') {
						cmd = 'c.1.shooting=fullauto';
						self.sendPTZ(self.ptzCommand, cmd);
						self.data.exposureShootingMode = 'fullauto';
						self.data.exposureMode = 'fullauto';
					}
					else {
						cmd = 'c.1.shooting=manual';
						self.sendPTZ(self.ptzCommand, cmd);
						self.data.exposureShootingMode = 'manual';
						cmd = 'c.1.exp=' + self.data.exposureMode;
						self.sendPTZ(self.ptzCommand, cmd);
					}
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.scene && s.scene.cmd) {
			actions.sceneMode = {
				name: 'Exposure - Scene Mode',
				options: [
					{
						type: 'dropdown',
						label: 'Scene Mode',
						id: 'val',
						default: s.scene.dropdown[0].id,
						choices: s.scene.dropdown
					}
				],
				callback: async (action) => {
					//scene is only selectable while the shooting mode is scene
					cmd = 'c.1.shooting=scene';
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.exposureShootingMode = 'scene';
					cmd = s.scene.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.sceneMode = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.aeGainLimit) {
			actions.aeGainLimit = {
				name: 'AE Gain Limit Max',
				options: [
					{
						type: 'number',
						label: 'Value',
						id: 'val',
						tooltip: 'Sets the Gain Limit Max',
						min: self.data.aeGainLimitMaxMin,
						max: self.data.aeGainLimitMaxMax,
						default: 330,
						step: 1,
						required: true,
						range: false
					}
				],
				callback: async (action) => {
					cmd = 'c.1.ae.gainlimit.max=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aeGainLimitMax = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.aeBrightness.cmd) {
			actions.aeBrightness = {
				name: 'AE Brightness',
				options: [
					{
						type: 'dropdown',
						label: 'AE Brightness',
						id: 'val',
						default: s.aeBrightness.dropdown[0].id,
						choices: s.aeBrightness.dropdown
					}
				],
				callback: async (action) => {
					cmd = 'c.1.ae.brightness=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aeBrightness = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}

			//Exposure compensation is what most cameras are riding on in P mode,
			//so it wants a step control for an encoder, not just a set (#51, #54)
			actions.aeBrightnessU = {
				name: 'AE Brightness Up',
				options: [
					{
						type: 'number',
						label: 'Steps',
						id: 'steps',
						default: 1
					}
				],
				callback: async (action) => {
					let choice = self.stepChoice(s.aeBrightness.dropdown, self.data.aeBrightness, 'up', action.options.steps);
					if (choice === undefined) {
						return;
					}
					cmd = 'c.1.ae.brightness=' + choice.id;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aeBrightness = choice.id;
					self.getCameraInformation_Delayed();
				}
			}

			actions.aeBrightnessD = {
				name: 'AE Brightness Down',
				options: [
					{
						type: 'number',
						label: 'Steps',
						id: 'steps',
						default: 1
					}
				],
				callback: async (action) => {
					let choice = self.stepChoice(s.aeBrightness.dropdown, self.data.aeBrightness, 'down', action.options.steps);
					if (choice === undefined) {
						return;
					}
					cmd = 'c.1.ae.brightness=' + choice.id;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aeBrightness = choice.id;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.aePhotometry.cmd) {
			actions.aePhotometry = {
				name: 'AE Photometry',
				options: [
					{
						type: 'dropdown',
						label: 'AE Photometry',
						id: 'val',
						default: s.aePhotometry.dropdown[0].id,
						choices: s.aePhotometry.dropdown
					}
				],
				callback: async (action) => {
					cmd = 'c.1.ae.photometry=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aePhotometry = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.aeFlickerReduct.cmd) {
			actions.aeFlickerReduct = {
				name: 'AE Flicker Reduct',
				options: [
					{
						type: 'dropdown',
						label: 'AE Flicker Reduct',
						id: 'val',
						default: s.aeFlickerReduct.dropdown[0].id,
						choices: s.aeFlickerReduct.dropdown
					}
				],
				callback: async (action) => {
					cmd = 'c.1.ae.flickerreduct=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aeFlickerReduct = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.aeResp) {
			actions.aeResp = {
				name: 'AE Resp',
				options: [
					{
						type: 'number',
						label: 'Value',
						id: 'val',
						tooltip: 'Sets the AE Resp Value',
						min: self.data.aeRespMin,
						max: self.data.aeRespMax,
						default: 1,
						step: 1,
						required: true,
						range: false
					}
				],
				callback: async (action) => {
					cmd = 'c.1.ae.resp=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.aeResp = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.shutter.cmd) {
			if (s.shutter.dropdown === undefined) {
				s.shutter.dropdown = c.CHOICES_SHUTTER_OTHER();
			}

			actions.shutterM = {
				name: 'Exposure - Shutter Mode (Auto Shutter)',
				options: [
					{
						type: 'dropdown',
						label: 'Auto / Manual Shutter',
						id: 'bol',
						default: 0,
						choices: [
							{ id: 0, label: 'Auto Shutter' },
							{ id: 1, label: 'Manual Shutter' },
						],
					},
				],
				callback: async (action) => {
					if (action.options.bol == 0) {
						cmd = 'c.1.me.shutter.mode=auto'
					}
					if (action.options.bol == 1) {
						cmd = 'c.1.me.shutter.mode=speed'
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.shutterToggle = {
				name: 'Exposure - Toggle Shutter Mode (Auto/Manual Shutter)',
				options: [],
				callback: async (action) => {
					if (self.data.shutterMode === 'auto') {
						self.data.shutterMode = 'speed';
					}
					else {
						self.data.shutterMode = 'auto';
					}
					cmd = 'c.1.me.shutter.mode=' + self.data.shutterMode;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.shutterUp = {
				name: 'Exposure - Shutter Up',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.shutter.dropdown, self.data.shutterValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.shutterIndex = s.shutter.dropdown.indexOf(choice);
					self.shutterValue = choice.id
					self.data.shutterValue = self.shutterValue;

					if (self.shutterValue === 'auto') {
						cmd = 'c.1.me.shutter.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.shutter.mode=speed'
						self.sendPTZ(self.ptzCommand, cmd)
						cmd = s.shutter.cmd + self.shutterValue
						self.sendPTZ(self.ptzCommand, cmd)
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.shutterDown = {
				name: 'Exposure - Shutter Down',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.shutter.dropdown, self.data.shutterValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.shutterIndex = s.shutter.dropdown.indexOf(choice);
					self.shutterValue = choice.id
					self.data.shutterValue = self.shutterValue;

					if (self.shutterValue === 'auto') {
						cmd = 'c.1.me.shutter.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.shutter.mode=speed'
						self.sendPTZ(self.ptzCommand, cmd)
						cmd = s.shutter.cmd + self.shutterValue
						self.sendPTZ(self.ptzCommand, cmd)
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.shutterSet = {
				name: 'Exposure - Set Shutter',
				options: [
					{
						type: 'dropdown',
						label: 'Shutter Setting',
						id: 'val',
						default: s.shutter.dropdown[0].id,
						choices: s.shutter.dropdown,
					},
				],
				callback: async (action) => {
					self.shutterValue = action.options.val;
					self.data.shutterValue = self.shutterValue;

					if (self.shutterValue === 'auto') {
						cmd = 'c.1.me.shutter.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.shutter.mode=speed'
						self.sendPTZ(self.ptzCommand, cmd)

						self.shutterIndex = s.shutter.dropdown.findIndex((SHUTTER) => SHUTTER.id == action.options.val);
						cmd = s.shutter.cmd + self.shutterValue;
						self.sendPTZ(self.ptzCommand, cmd);
					}
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.iris.cmd) {
			if (s.iris.dropdown === undefined) {
				s.iris.dropdown = c.CHOICES_IRIS_OTHER();
			}

			actions.irisU = {
				name: 'Exposure - Iris Up',
				options: [
					{
						type: 'number',
						label: 'Steps',
						id: 'steps',
						default: 1
					}
				],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.iris.dropdown, self.data.irisValue, 'up', action.options.steps);
					if (choice === undefined) {
						return;
					}
					self.irisIndex = s.iris.dropdown.indexOf(choice);
					self.irisValue = choice.id
					self.data.irisValue = self.irisValue;

					if (self.irisValue === 'auto') {
						cmd = 'c.1.me.diaphragm.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.diaphragm.mode=manual'
						self.sendPTZ(self.ptzCommand, cmd)
						cmd = s.iris.cmd + self.irisValue
						self.sendPTZ(self.ptzCommand, cmd)
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.irisD = {
				name: 'Exposure - Iris Down',
				options: [
					{
						type: 'number',
						label: 'Steps',
						id: 'steps',
						default: 1
					}
				],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.iris.dropdown, self.data.irisValue, 'down', action.options.steps);
					if (choice === undefined) {
						return;
					}
					self.irisIndex = s.iris.dropdown.indexOf(choice);
					self.irisValue = choice.id
					self.data.irisValue = self.irisValue;

					if (self.irisValue === 'auto') {
						cmd = 'c.1.me.diaphragm.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.diaphragm.mode=manual'
						self.sendPTZ(self.ptzCommand, cmd)
						cmd = s.iris.cmd + self.irisValue
						self.sendPTZ(self.ptzCommand, cmd)
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.irisS = {
				name: 'Exposure - Set Iris',
				options: [
					{
						type: 'dropdown',
						label: 'Iris Setting',
						id: 'val',
						default: s.iris.dropdown[0].id,
						choices: s.iris.dropdown,
					},
				],
				callback: async (action) => {
					self.irisIndex = s.iris.dropdown.findIndex((IRIS) => IRIS.id == action.options.val);
					self.irisValue = action.options.val;
					self.data.irisValue = self.irisValue;

					if (self.irisValue === 'auto') {
						cmd = 'c.1.me.diaphragm.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.diaphragm.mode=manual'
						self.sendPTZ(self.ptzCommand, cmd)

						cmd = s.iris.cmd + self.irisValue;
						self.sendPTZ(self.ptzCommand, cmd);
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.irisM = {
				name: 'Exposure - Iris Mode (Auto Iris)',
				options: [
					{
						type: 'dropdown',
						label: 'Auto / Manual Iris',
						id: 'bol',
						default: 0,
						choices: [
							{ id: 0, label: 'Auto Iris' },
							{ id: 1, label: 'Manual Iris' },
						],
					},
				],
				callback: async (action) => {
					if (action.options.bol == 0) {
						cmd = 'c.1.me.diaphragm.mode=auto'
					}
					if (action.options.bol == 1) {
						cmd = 'c.1.me.diaphragm.mode=manual'
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.irisToggle = {
				name: 'Exposure - Toggle Iris Mode (Auto/Manual Iris)',
				options: [],
				callback: async (action) => {
					if (self.data.irisMode === 'auto') {
						self.data.irisMode = 'manual';
					}
					else {
						self.data.irisMode = 'auto';
					}
					cmd = 'c.1.me.diaphragm.mode=' + self.data.irisMode;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.gain.cmd) {
			if (s.gain.dropdown === undefined) {
				s.gain.dropdown = c.CHOICES_GAIN_OTHER();
			}

			actions.gainU = {
				name: 'Exposure - Gain Up',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.gain.dropdown, self.data.gainValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.gainIndex = s.gain.dropdown.indexOf(choice);
					self.gainValue = choice.id
					self.data.gainValue = self.gainValue;

					if (self.gainValue === 'auto') {
						cmd = 'c.1.me.gain.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.gain.mode=manual'
						self.sendPTZ(self.ptzCommand, cmd)
						cmd = s.gain.cmd + self.gainValue
						self.sendPTZ(self.ptzCommand, cmd)
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.gainD = {
				name: 'Exposure - Gain Down',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.gain.dropdown, self.data.gainValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.gainIndex = s.gain.dropdown.indexOf(choice);
					self.gainValue = choice.id
					self.data.gainValue = self.gainValue;

					if (self.gainValue === 'auto') {
						cmd = 'c.1.me.gain.mode=auto'
						self.sendPTZ(self.ptzCommand, cmd)
					}
					else {
						cmd = 'c.1.me.gain.mode=manual'
						self.sendPTZ(self.ptzCommand, cmd)
						cmd = s.gain.cmd + self.gainValue
						self.sendPTZ(self.ptzCommand, cmd)
					}
					self.getCameraInformation_Delayed();
				}
			}

			actions.gainToggle = {
				name: 'Exposure - Toggle Gain Mode (Auto/Manual Gain)',
				options: [],
				callback: async (action) => {
					if (self.data.gainMode === 'auto') {
						self.data.gainMode = 'manual';
					}
					else {
						self.data.gainMode = 'auto';
					}
					cmd = 'c.1.me.gain.mode=' + self.data.gainMode;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.gainMode = {
				name: 'Exposure - Gain Mode (Auto/Manual Gain)',
				options: [
					{
						type: 'dropdown',
						label: 'Auto / Manual Gain',
						id: 'bol',
						default: 0,
						choices: [
							{ id: 'auto', label: 'Auto Gain' },
							{ id: 'manual', label: 'Manual Gain' },
						],
					},
				],
				callback: async (action) => {
					if (action.options.bol == 'auto') {
						cmd = 'c.1.me.gain.mode=auto'
					}
					if (action.options.bol == 'manual') {
						cmd = 'c.1.me.gain.mode=manual'
					}
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.gainS = {
				name: 'Exposure - Set Gain',
				options: [
					{
						type: 'dropdown',
						label: 'Gain setting',
						id: 'val',
						default: s.gain.dropdown[0].id,
						choices: s.gain.dropdown,
					},
				],
				callback: async (action) => {
					self.gainIndex = s.gain.dropdown.findIndex((GAIN) => GAIN.id == action.options.val);
					self.gainValue = action.options.val
					self.data.gainValue = self.gainValue

					//Force manual mode so we can set the gain value
					cmd = 'c.1.me.gain.mode=manual'
					self.sendPTZ(self.ptzCommand, cmd)

					cmd = s.gain.cmd + self.gainValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed()
				}
			}
		}

		if (s.ndfilter.cmd) {
			if (s.ndfilter.dropdown === undefined) {
				s.ndfilter.dropdown = c.CHOICES_NDFILTER_OTHER;
			}

			actions.ndfilterUp = {
				name: 'Exposure - ND Filter Up',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.ndfilter.dropdown, self.data.ndfilterValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.ndfilterIndex = s.ndfilter.dropdown.indexOf(choice);
					self.ndfilterValue = choice.id
					self.data.ndfilterValue = self.ndfilterValue;
					cmd = s.ndfilter.cmd + self.ndfilterValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.ndfilterDown = {
				name: 'Exposure - ND Filter Down',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.ndfilter.dropdown, self.data.ndfilterValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.ndfilterIndex = s.ndfilter.dropdown.indexOf(choice);
					self.ndfilterValue = choice.id
					self.data.ndfilterValue = self.ndfilterValue;
					cmd = s.ndfilter.cmd + self.ndfilterValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.filterSet = {
				name: 'Exposure - Set ND Filter',
				options: [
					{
						type: 'dropdown',
						label: 'ND Filter Setting',
						id: 'val',
						default: s.ndfilter.dropdown[0].id,
						choices: s.ndfilter.dropdown,
					},
				],
				callback: async (action) => {
					self.ndfilterIndex = s.ndfilter.dropdown.findIndex((NDFILTER) => NDFILTER.id == action.options.val);
					self.ndfilterValue = action.options.val;
					self.data.ndfilterValue = self.ndfilterValue;
					cmd = s.ndfilter.cmd + self.ndfilterValue;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.ndMode && s.ndMode.cmd) {
			actions.ndMode = {
				name: 'Exposure - ND Filter Mode',
				options: [
					{
						type: 'dropdown',
						label: 'ND Filter Mode',
						id: 'val',
						default: s.ndMode.dropdown[0].id,
						choices: s.ndMode.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.ndMode.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.ndMode = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.gainIncrement && s.gainIncrement.cmd) {
			actions.gainIncrement = {
				name: 'Exposure - Gain Increment',
				options: [
					{
						type: 'dropdown',
						label: 'Gain Increment',
						id: 'val',
						default: s.gainIncrement.dropdown[0].id,
						choices: s.gainIncrement.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.gainIncrement.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.gainIncrement = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.irisIncrement && s.irisIncrement.cmd) {
			actions.irisIncrement = {
				name: 'Exposure - Iris Increment',
				options: [
					{
						type: 'dropdown',
						label: 'Iris Increment',
						id: 'val',
						default: s.irisIncrement.dropdown[0].id,
						choices: s.irisIncrement.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.irisIncrement.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.irisIncrement = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.irisFine == true) {
			actions.irisFine = {
				name: 'Exposure - Iris Fine On/Off',
				options: [
					{
						type: 'dropdown',
						label: 'On/Off',
						id: 'val',
						default: 'off',
						choices: [
							{ id: 'off', label: 'Off' },
							{ id: 'on', label: 'On' }
						],
					},
				],
				callback: async (action) => {
					cmd = 'c.1.me.diaphragm.fine=' + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.irisFine = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		//Sharpness, noise reduction and face detection AF: documented for these
		//models but never exposed. All three are plain enumerated/ranged
		//parameters, so they follow the same shape as the other set actions.
		if (s.sharpness && s.sharpness.cmd) {
			actions.sharpnessSet = {
				name: 'Picture - Set Sharpness',
				options: [
					{
						type: 'dropdown',
						label: 'Sharpness Level',
						id: 'val',
						default: '0',
						choices: s.sharpness.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.sharpness.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.sharpness = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}

			actions.sharpnessU = {
				name: 'Picture - Sharpness Up',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.sharpness.dropdown, self.data.sharpness, 'up');
					if (choice === undefined) {
						return;
					}
					cmd = s.sharpness.cmd + choice.id;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.sharpness = choice.id;
					self.getCameraInformation_Delayed();
				}
			}

			actions.sharpnessD = {
				name: 'Picture - Sharpness Down',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.sharpness.dropdown, self.data.sharpness, 'down');
					if (choice === undefined) {
						return;
					}
					cmd = s.sharpness.cmd + choice.id;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.sharpness = choice.id;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.noiseReduction && s.noiseReduction.cmd) {
			actions.noiseReductionSet = {
				name: 'Picture - Set Noise Reduction',
				options: [
					{
						type: 'dropdown',
						label: 'Noise Reduction Level',
						id: 'val',
						default: '0',
						choices: s.noiseReduction.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.noiseReduction.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.noiseReduction = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.focusDetect && s.focusDetect.cmd) {
			actions.focusDetect = {
				name: 'Lens - Focus - Face Detection AF',
				options: [
					{
						type: 'dropdown',
						label: 'Face Detection AF',
						id: 'val',
						default: s.focusDetect.dropdown[0].id,
						choices: s.focusDetect.dropdown
					}
				],
				callback: async (action) => {
					cmd = s.focusDetect.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.focusDetect = action.options.val;
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.pedestal.cmd) {
			if (s.pedestal.dropdown === undefined) {
				s.pedestal.dropdown = c.CHOICES_PEDESTAL_OTHER();
			}

			actions.pedestalUp = {
				name: 'Exposure - Pedestal Up',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.pedestal.dropdown, self.data.pedestalValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.pedestalIndex = s.pedestal.dropdown.indexOf(choice);
					self.pedestalValue = choice.id
					self.data.pedestalValue = self.pedestalValue;
					cmd = s.pedestal.cmd + self.pedestalValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.pedestalDown = {
				name: 'Exposure - Pedestal Down',
				options: [],
				callback: async (action) => {
					//step from what the camera last reported, not a cached cursor
					let choice = self.stepChoice(s.pedestal.dropdown, self.data.pedestalValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.pedestalIndex = s.pedestal.dropdown.indexOf(choice);
					self.pedestalValue = choice.id
					self.data.pedestalValue = self.pedestalValue;
					cmd = s.pedestal.cmd + self.pedestalValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.pedestalSet = {
				name: 'Exposure - Set Pedestal',
				options: [
					{
						type: 'dropdown',
						label: 'Pedestal Setting',
						id: 'val',
						default: s.pedestal.dropdown[0].id,
						choices: s.pedestal.dropdown,
					},
				],
				callback: async (action) => {
					self.pedestalIndex = s.pedestal.dropdown.findIndex((PEDESTAL) => PEDESTAL.id == action.options.val);
					self.pedestalValue = s.pedestal.dropdown[self.pedestalIndex].id
					self.data.pedestalValue = self.pedestalValue;
					cmd = s.pedestal.cmd + self.pedestalValue;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}
		}

		// ##########################
		// #### White Balance Actions ####
		// ##########################

		if (s.whitebalanceMode.cmd) {
			if (s.whitebalanceMode.dropdown === undefined) {
				s.whitebalanceMode.dropdown = c.CHOICES_WBMODE_OTHER;
			}

			actions.whitebalanceModeSet = {
				name: 'White Balance - Set Mode',
				options: [
					{
						type: 'dropdown',
						label: 'White Balance Mode Setting',
						id: 'val',
						default: s.whitebalanceMode.dropdown[0].id,
						choices: s.whitebalanceMode.dropdown,
					},
				],
				callback: async (action) => {
					cmd = s.whitebalanceMode.cmd + action.options.val;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}

			actions.whitebalanceModeToggle = {
				name: 'White Balance Mode Toggle',
				options: [],
				callback: async (action) => {
					self.whitebalanceModeIndex = s.whitebalanceMode.dropdown.findIndex((WBMODE) => WBMODE.id == self.data.whitebalanceMode);

					if (!self.whitebalanceModeIndex) {
						self.whitebalanceModeIndex = 0;
					}

					if (self.whitebalanceModeIndex >= s.whitebalanceMode.dropdown.length - 1) {
						self.whitebalanceModeIndex = 0;
					} else if (self.whitebalanceModeIndex < s.whitebalanceMode.dropdown.length - 1) {
						self.whitebalanceModeIndex++;
					}

					self.whitebalanceMode = s.whitebalanceMode.dropdown[self.whitebalanceModeIndex].id
					self.data.whitebalanceMode = self.whitebalanceMode;

					cmd = s.whitebalanceMode.cmd + self.data.whitebalanceMode;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}

			actions.whitebalanceCalibration = {
				name: 'White Balance Calibration',
				options: [
					{
						type: 'dropdown',
						label: 'White Balance Mode',
						id: 'mode',
						default: 'a',
						choices: [ { id: 'a', label: 'WB A Mode'}, { id: 'b', label: 'WB B Mode'}]
					}
				],
				callback: async (action) => {
					cmd = 'c.1.wb.action=one_shot_' + action.options.mode;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.kelvin.cmd) {
			if (s.kelvin.dropdown === undefined) {
				s.kelvin.dropdown = c.CHOICES_KELVIN_OTHER();
			}
			actions.kelvinUp = {
				name: 'White Balance - Kelvin Value Up',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.kelvin.dropdown, self.data.kelvinValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.kelvinValue = choice.id;
					self.data.kelvinValue = self.kelvinValue;
					cmd = s.kelvin.cmd + self.kelvinValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.kelvinDown = {
				name: 'White Balance - Kelvin Value Down',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.kelvin.dropdown, self.data.kelvinValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.kelvinValue = choice.id;
					self.data.kelvinValue = self.kelvinValue;
					cmd = s.kelvin.cmd + self.kelvinValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.kelvinSet = {
				name: 'White Balance - Set Kelvin Value',
				options: [
					{
						type: 'dropdown',
						label: 'Kelvin Setting',
						id: 'val',
						default: s.kelvin.dropdown[0].id,
						choices: s.kelvin.dropdown,
					},
				],
				callback: async (action) => {
					self.kelvinIndex = s.kelvin.dropdown.findIndex((KELVIN) => KELVIN.id == action.options.val);
					self.kelvinValue = action.options.val;
					self.data.kelvinValue = self.kelvinValue;
					cmd = s.kelvin.cmd + self.kelvinValue;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.rGain.cmd) {
			if (s.rGain.dropdown === undefined) {
				s.rGain.dropdown = c.CHOICES_RGAIN_OTHER();
			}
			actions.rGainUp = {
				name: 'White Balance - Red Gain Up',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.rGain.dropdown, self.data.rGainValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.rGainValue = choice.id
					self.data.rGainValue = self.rGainValue;
					cmd = s.rGain.cmd + self.rGainValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.rGainDown = {
				name: 'White Balance - Red Gain Down',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.rGain.dropdown, self.data.rGainValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.rGainValue = choice.id
					self.data.rGainValue = self.rGainValue;
					cmd = s.rGain.cmd + self.rGainValue
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.rGainSet = {
				name: 'White Balance - Set Red Gain',
				options: [
					{
						type: 'dropdown',
						label: 'Red Gain Setting',
						id: 'val',
						default: s.rGain.dropdown[0].id,
						choices: s.rGain.dropdown
					},
				],
				callback: async (action) => {
					self.rGainIndex = s.rGain.dropdown.findIndex((RGAIN) => RGAIN.id == action.options.val);
					self.rGainValue = action.options.val;
					self.data.rGainValue = self.rGainValue;
					cmd = s.rGain.cmd + self.rGainValue;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}
		}

		if (s.bGain.cmd) {
			if (s.bGain.dropdown === undefined) {
				s.bGain.dropdown = c.CHOICES_BGAIN_OTHER();
			}
			actions.bGainUp = {
				name: 'White Balance - Blue Gain Up',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.bGain.dropdown, self.data.bGainValue, 'up');
					if (choice === undefined) {
						return;
					}
					self.bGainValue = choice.id
					self.data.bGainValue = self.bGainValue;
					cmd = s.bGain.cmd + self.bGainValue;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.bGainDown = {
				name: 'White Balance - Blue Gain Down',
				options: [],
				callback: async (action) => {
					let choice = self.stepChoice(s.bGain.dropdown, self.data.bGainValue, 'down');
					if (choice === undefined) {
						return;
					}
					self.bGainValue = choice.id
					self.data.bGainValue = self.bGainValue;
					cmd = s.bGain.cmd + self.bGainValue;
					self.sendPTZ(self.ptzCommand, cmd)
					self.getCameraInformation_Delayed();
				}
			}

			actions.bGainSet = {
				name: 'White Balance - Set Blue Gain',
				options: [
					{
						type: 'dropdown',
						label: 'Blue Gain Setting',
						id: 'val',
						default: s.bGain.dropdown[0].id,
						choices: s.bGain.dropdown,
					},
				],
				callback: async (action) => {
					self.bGainIndex = s.bGain.dropdown.findIndex((BGAIN) => BGAIN.id == action.options.val);
					self.bGainValue = action.options.val;
					self.data.bGainValue = self.bGainValue;
					cmd = s.bGain.cmd + self.bGainValue;
					self.sendPTZ(self.ptzCommand, cmd);
					self.getCameraInformation_Delayed();
				}
			}
		}

		// #########################
		// ####  Other Actions  ####
		// #########################

		if (s.colorBars == true) {
			actions.colorBarsOff = {
				name: 'Other - Color Bars Off',
				options: [],
				callback: async (action) => {
					cmd = 'c.1.colorbar=off'
					self.sendPTZ(self.ptzCommand, cmd)
					self.data.colorBars = 'off';
					self.getCameraInformation_Delayed();
				}
			}

			actions.colorBarsOn = {
				name: 'Other - Color Bars On',
				options: [],
				callback: async (action) => {
					cmd = 'c.1.colorbar=on'
					self.sendPTZ(self.ptzCommand, cmd)
					self.data.colorBars = 'on';
					self.getCameraInformation_Delayed();
				}
			}

			actions.colorBarsToggle = {
				name: 'Other - Color Bars Toggle On/Off',
				options: [],
				callback: async (action) => {
					let cmd = 'c.1.colorbar='
					if (self.data.colorBars) {
						if (self.data.colorBars == 'on') {
							cmd += 'off'
							self.data.colorBars = 'off';
						}
						else {
							cmd += 'on'
							self.data.colorBars = 'on';
						}
						self.sendPTZ(self.ptzCommand, cmd)
						self.getCameraInformation_Delayed();
					}
				}
			}
		}

		// #########################
		// #### Presets Actions ####
		// #########################

		if (s.presets == true) {
			actions.savePset = {
				name: 'Preset - Save',
				options: [
					{
						type: 'checkbox',
						label: 'Use variables as Preset Number',
						id: 'use_variables',
						default: false
					},
					{
						type: 'dropdown',
						label: 'Preset Number',
						id: 'val',
						default: c.CHOICES_PRESETS()[0].id,
						choices: c.CHOICES_PRESETS(),
						isVisible: (options) => !options['use_variables'],
					},
					{
						type: 'textinput',
						label: 'Preset Number',
						id: 'val_v',
						default: '$(canon-ptz:presetLastUsedNumber)',
						tooltip: 'Use variable to select preset.',
						useVariables: { local: true },
						isVisible: (options) => !!options['use_variables'],
					},
					{
						type: 'textinput',
						label: 'Preset Name',
						id: 'name',
						default: '$(canon-ptz:presetLastUsed)',
						tooltip: 'Set the name of the preset.',
						useVariables: { local: true }
					},
					{
						type: 'dropdown',
						label: 'Where the save options come from',
						id: 'save_source',
						default: 'button',
						choices: [
							{ id: 'button', label: 'This button (checkboxes below)' },
							{ id: 'module', label: 'Module toggles (shared by every Save button)' },
							{ id: 'variables', label: 'Variables' },
						],
						tooltip: 'Module toggles are flipped by the "Preset - Set Save Option" action, so one set of switches changes what every Save button writes.'
					},
					{
						type: 'static-text',
						id: 'save_module_info',
						label: 'Module Toggles',
						value: 'This button follows the module toggles. Flip them with the "Preset - Set Save Option" action, or with the buttons in the "Preset Save Options" preset category. Current state: $(canon-ptz:savePresetOptions)',
						isVisible: (options) => options['save_source'] === 'module',
					},
					//The checkbox and the variable input for each option are built from
					//the same list, so the six stay in step with the command builder below
					...c.SAVE_PRESET_OPTIONS.flatMap((option) => ([
						{
							type: 'checkbox',
							label: 'Save ' + option.label,
							id: option.id,
							default: true,
							isVisible: (options) => (options['save_source'] ?? 'button') === 'button',
						},
						{
							type: 'textinput',
							label: 'Save ' + option.label,
							id: option.id + '_v',
							default: 'true',
							tooltip: 'true/false, 1/0, yes/no, on/off.',
							useVariables: { local: true },
							isVisible: (options) => options['save_source'] === 'variables',
						},
					])),
				],
				callback: async (action, context) => {
					let presetName = await context.parseVariablesInString(action.options.name);
					let presetNumber = action.options.val;

					if (action.options.use_variables) {
						presetNumber = await context.parseVariablesInString(action.options.val_v);
					}

					if (isNaN(presetNumber) || presetNumber < 1 || presetNumber > 100) {
						self.log('info', `Preset must be a number between 1 and 100. Value entered: ${presetNumber}`);
						return;
					}

					//each option comes from this button, from the module toggles, or from
					//a variable that resolves to one. Buttons saved before save_source
					//existed only carry the old use_variables_save checkbox.
					let source = action.options.save_source ?? (action.options.use_variables_save ? 'variables' : 'button');

					let saveOptions = {};
					for (const option of c.SAVE_PRESET_OPTIONS) {
						if (source === 'variables') {
							saveOptions[option.key] = self.parseBoolean(await context.parseVariablesInString(action.options[option.id + '_v']));
						}
						else if (source === 'module') {
							saveOptions[option.key] = self.data.savePresetOptions[option.key] == true;
						}
						else {
							saveOptions[option.key] = !!action.options[option.id];
						}
					}

					cmd = 'p=' + presetNumber + '&name=' + presetName;

					if (c.SAVE_PRESET_OPTIONS.every((option) => saveOptions[option.key])) {
						cmd += '&all=enabled';
					}
					else {
						for (const option of c.SAVE_PRESET_OPTIONS) {
							cmd += '&' + option.cmd + '=' + (saveOptions[option.key] ? 'enabled' : 'disabled');
						}
					}

					self.stopCustomTrace();

					self.checkVariables();
					self.checkFeedbacks();

					self.sendPTZ(self.savePresetCommand, cmd);
				}
			}

			actions.savePresetOption = {
				name: 'Preset - Set Save Option',
				options: [
					{
						type: 'dropdown',
						label: 'Option',
						id: 'option',
						default: 'ptz',
						choices: [
							...c.CHOICES_SAVE_PRESET_OPTIONS(),
							{ id: 'all', label: 'All Options' },
						],
					},
					{
						type: 'dropdown',
						label: 'State',
						id: 'state',
						default: 'toggle',
						choices: [
							{ id: 'toggle', label: 'Toggle' },
							{ id: 'true', label: 'On (save it)' },
							{ id: 'false', label: 'Off (leave it alone)' },
						],
						tooltip: 'Toggle All flips each option on its own rather than forcing them all one way.'
					},
				],
				callback: async (action) => {
					self.setSavePresetOption(action.options.option, action.options.state);
				}
			}

			actions.setMultiplePresetNames = {
				name: 'Preset - Set Multiple Preset Names',
				options: [],
				callback: async (action, context) => {
					let opt = action.options;

					for (let i = 1; i <= 30; i++) {
						let presetName = await context.parseVariablesInString(opt[`preset${i}_name`]);
						cmd = `p=${i}&name=${presetName}`;
						self.sendPTZ(self.savePresetCommand, cmd);
					}

					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			for (let i = 1; i <= 30; i++) {
				let optionObj = {
					type: 'dropdown',
					label: `Preset ${i} Name`,
					id: `preset${i}_name`,
					default: `${i}`,
					tooltip: `Set the name of Preset ${i}.`,
					useVariables: { local: true }
				};

				actions.setMultiplePresetNames.options.push(optionObj);
			}

			actions.recallPset = {
				name: 'Preset - Recall',
				options: [
					{
						type: 'dropdown',
						label: 'Preset Number',
						id: 'val',
						default: c.CHOICES_PRESETS()[0].id,
						choices: c.CHOICES_PRESETS(),
					},
				],
				callback: async (action) => {
					//need to determine drive mode first (normal, time, speed) and then recall with appropriate command
					if (!self.presetRecallMode) {
						self.presetRecallMode = 'normal';
						self.data.presetRecallMode = 'normal';
					}

					cmd = 'p=' + action.options.val;

					switch(self.presetRecallMode) {
						case 'time':
							cmd += '&p.ptztime=' + self.data.presetTimeValue;
							break;
						case 'speed':
							cmd += '&p.ptzspeed=' + self.data.presetSpeedValue;
							break;
					}

					self.data.presetLastUsed = parseInt(action.options.val);

					self.stopCustomTrace();
					self.sendPTZ(self.ptzCommand, cmd);
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.recallPset = {
				name: 'Preset - Recall (by number)',
				options: [
					{
						type: 'textinput',
						label: 'Preset Number',
						id: 'val',
						default: 1,
						useVariables: { local: true }
					},
				],
				callback: async (action, context) => {
					//need to determine drive mode first (normal, time, speed) and then recall with appropriate command
					if (!self.presetRecallMode) {
						self.presetRecallMode = 'normal';
						self.data.presetRecallMode = 'normal';
					}

					let val = parseInt(await context.parseVariablesInString(action.options.val));

					//make sure its a number and is between 1 and 100
					if (isNaN(val)) {
						val = 1;
					}
					else if (val < 1) {
						val = 1;
					}
					else if (val > 100) {
						val = 100;
					}

					cmd = 'p=' + val;

					switch(self.presetRecallMode) {
						case 'time':
							cmd += '&p.ptztime=' + self.data.presetTimeValue;
							break;
						case 'speed':
							cmd += '&p.ptzspeed=' + self.data.presetSpeedValue;
							break;
					}

					self.data.presetLastUsed = val;

					self.stopCustomTrace();
					self.sendPTZ(self.ptzCommand, cmd);
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.recallMotionPset = {
				name: 'Preset - Motion Between Two Presets',
				options: [
					{
						type: 'textinput',
						label: 'First Preset',
						id: 'preset1',
						default: 1,
						useVariables: { local: true },
					},
					{
						type: 'textinput',
						label: 'Second Preset',
						id: 'preset2',
						default: 2,
						useVariables: { local: true },
					},
					{
						type: 'textinput',
						label: 'Time (in seconds 2-60)',
						id: 'time',
						default: 10,
						useVariables: { local: true },
					},
					{
						type: 'textinput',
						label: 'Loops',
						id: 'loops',
						default: 1,
						useVariables: { local: true },
					}
				],
				callback: async (action, context) => {
					let preset1 = self.clampPreset(await context.parseVariablesInString(action.options.preset1), 1);
					let preset2 = self.clampPreset(await context.parseVariablesInString(action.options.preset2), 2);

					let seconds = parseInt(await context.parseVariablesInString(action.options.time));
					if (isNaN(seconds) || seconds < 2) {
						seconds = 2;
					}
					else if (seconds > 60) {
						seconds = 60;
					}
					const time = seconds * 1000;

					let loops = parseInt(await context.parseVariablesInString(action.options.loops));
					if (isNaN(loops) || loops < 1) {
						loops = 1;
					}
					else if (loops > 100) {
						loops = 100;
					}

					//a motion already running would otherwise fight this one for the head
					self.stopMotionPset();
					self.stopCustomTrace();

					self.motionPsetRunning = true;

					self.log('debug', `Motion between presets ${preset1} and ${preset2}, ${seconds}s per leg, ${loops} loop(s).`);

					cmd = 'p=' + preset1 + '&p.ptzspeed=100';
					self.sendPTZ(self.ptzCommand, cmd);
					self.data.presetLastUsed = preset1;
					self.checkVariables();
					self.checkFeedbacks();

					//let the head reach the starting preset before timing the first leg
					self.motionPsetTimer = setTimeout(() => {
						leg(preset2, loops);
					}, 1000);

					//One leg of the swing. Each leg is scheduled only after the
					//previous one has been sent, so a stop between legs ends it.
					function leg(preset, remaining) {
						if (self.motionPsetRunning !== true) {
							return;
						}

						let cmd = 'p=' + preset + '&p.ptztime=' + time;
						self.sendPTZ(self.ptzCommand, cmd);
						self.data.presetLastUsed = preset;
						self.checkVariables();
						self.checkFeedbacks();

						const next = (preset === preset2) ? preset1 : preset2;
						//a loop is one full there-and-back, so only count down
						//when we are heading back to the first preset
						const left = (preset === preset2) ? remaining : remaining - 1;

						if (left <= 0 && preset === preset1) {
							self.motionPsetRunning = false;
							self.log('debug', 'Motion between presets finished.');
							return;
						}

						self.motionPsetTimer = setTimeout(() => {
							leg(next, left);
						}, time);
					}
				}
			}

			actions.stopMotionPset = {
				name: 'Preset - Stop Motion Between Two Presets',
				options: [],
				callback: async (action) => {
					self.stopMotionPset();
				}
			}

						actions.recallPsetFast = {
				name: 'Preset - Recall Fast (by number)',
				options: [
					{
						type: 'textinput',
						label: 'Preset Number',
						id: 'val',
						default: 1,
						useVariables: { local: true },
						//useExpressions is not part of @companion-module/base 1.11.0 and is
						//currently ignored; it needs a base version that defines it
						useExpressions: true
					},
				],
				callback: async (action, context) => {
					let val = parseInt(await context.parseVariablesInString(action.options.val));

					//make sure its a number and is between 1 and 100
					if (isNaN(val)) {
						val = 1;
					}
					else if (val < 1) {
						val = 1;
					}
					else if (val > 100) {
						val = 100;
					}

					cmd = 'p=' + val + '&p.ptzspeed=100';

					self.data.presetLastUsed = val;

					self.stopCustomTrace();
					self.sendPTZ(self.ptzCommand, cmd);
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.deletePset = {
				name: 'Preset - Delete (by number)',
				options: [
					{
						type: 'textinput',
						label: 'Preset Number',
						id: 'val',
						default: 1,
						useVariables: { local: true }
					},
				],
				callback: async (action, context) => {
					let val = parseInt(await context.parseVariablesInString(action.options.val));

					cmd = `p=${val}&all=disabled`;

					self.checkVariables();
					self.checkFeedbacks();

					self.sendPTZ(self.savePresetCommand, cmd);
				}
			}
		}

		if (s.presets == true) {
			actions.recallModePsetToggle = {
				name: 'Preset - Toggle Recall Mode',
				options: [],
				callback: async (action) => {
					self.presetRecallModeIndex = c.CHOICES_PRESETRECALLMODES.findIndex((PRESETRECALLMODE) => PRESETRECALLMODE.id == self.data.presetRecallMode);

					if (!self.presetRecallModeIndex) {
						self.presetRecallModeIndex = 0;
					}

					if (self.presetRecallModeIndex >= c.CHOICES_PRESETRECALLMODES.length - 1) {
						self.presetRecallModeIndex = 0;
					} else if (self.presetRecallModeIndex < c.CHOICES_PRESETRECALLMODES.length - 1) {
						self.presetRecallModeIndex++;
					}

					self.presetRecallMode = c.CHOICES_PRESETRECALLMODES[self.presetRecallModeIndex].id
					self.data.presetRecallMode = self.presetRecallMode;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.recallModePset = {
				name: 'Preset - Set Recall Mode',
				options: [
					{
						type: 'dropdown',
						label: 'Preset Mode',
						id: 'val',
						default: c.CHOICES_PRESETRECALLMODES[0].id,
						choices: c.CHOICES_PRESETRECALLMODES
					},
				],
				callback: async (action) => {
					self.presetRecallMode = action.options.val;
					self.data.presetRecallMode = action.options.val;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}
		}

		if (s.timePset == true) {
			actions.timePsetUp = {
				name: 'Preset - Drive Time Up',
				options: [],
				callback: async (action) => {
					let choices_pstime = c.CHOICES_PSTIME();

					if (self.presetDriveTimeIndex >= choices_pstime.length) {
						self.presetDriveTimeIndex = choices_pstime.length
					} else if (self.presetDriveTimeIndex < choices_pstime.length) {
						self.presetDriveTimeIndex++
					}
					self.presetTimeValue = choices_pstime[self.presetDriveTimeIndex].id
					self.data.presetTimeValue = self.presetTimeValue;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.timePsetDown = {
				name: 'Preset - Drive Time Down',
				options: [],
				callback: async (action) => {
					let choices_pstime = c.CHOICES_PSTIME();

					if (self.presetDriveTimeIndex <= 0) {
						self.presetDriveTimeIndex = 0
					} else if (self.presetDriveTimeIndex > 0) {
						self.presetDriveTimeIndex--
					}
					self.presetTimeValue = choices_pstime[self.presetDriveTimeIndex].id
					self.data.presetTimeValue = self.presetTimeValue;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.timePset = {
				name: 'Preset - Set Drive Time',
				options: [
					{
						type: 'dropdown',
						label: 'Time Seconds',
						id: 'time',
						default: 2000,
						choices: c.CHOICES_PSTIME(),
					},
				],
				callback: async (action) => {
					self.presetRecallTime = action.options.time;
					self.data.presetTimeValue = action.options.time;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.timePsetVariable = {
				name: 'Preset - Set Drive Time (with variable)',
				options: [
					{
						type: 'textinput',
						label: 'Time Seconds (between 2-99)',
						id: 'time',
						default: '2',
						useVariables: { local: true }
					},
				],
				callback: async (action, context) => {
					let recallTime = await context.parseVariablesInString(action.options.time);
					//make sure it is in a valid range and is an integer
					recallTime = parseInt(recallTime);
					if (!isNaN(recallTime) && recallTime > 1 && recallTime <= 99) {
						recallTime = recallTime * 1000;
						self.presetRecallTime = recallTime;
						self.data.presetTimeValue = recallTime;

						self.stopCustomTrace();
						self.checkVariables();
						self.checkFeedbacks();
					}
					else {
						self.log('info', 'Time value must be between 2 and 99. Value entered: ' + (recallTime / 1000));
					}
				}
			}
		}

		if (s.speedPset == true) {
			actions.speedPsetUp = {
				name: 'Preset - Drive Speed Up',
				options: [],
				callback: async (action) => {
					let choices_psspeed = c.CHOICES_PSSPEED();

					if (self.presetDriveSpeedIndex >= choices_psspeed.length) {
						self.presetDriveSpeedIndex = choices_psspeed.length
					} else if (self.presetDriveSpeedIndex < choices_psspeed.length) {
						self.presetDriveSpeedIndex++
					}
					self.presetSpeedValue = choices_psspeed[self.presetDriveSpeedIndex].id
					self.data.presetSpeedValue = self.presetSpeedValue;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.speedPsetDown = {
				name: 'Preset - Drive Speed Down',
				options: [],
				callback: async (action) => {
					let choices_psspeed = c.CHOICES_PSSPEED();

					if (self.presetDriveSpeedIndex <= 0) {
						self.presetDriveSpeedIndex = 0
					} else if (self.presetDriveSpeedIndex > 0) {
						self.presetDriveSpeedIndex--
					}
					self.presetSpeedValue = choices_psspeed[self.presetDriveSpeedIndex].id
					self.data.presetSpeedValue = self.presetSpeedValue;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.speedPset = {
				name: 'Preset - Set Drive Speed',
				options: [
					{
						type: 'dropdown',
						label: 'Speed Setting',
						id: 'speed',
						default: 100,
						choices: c.CHOICES_PSSPEED(),

					},
				],
				callback: async (action) => {
					self.presetRecallSpeed = action.options.speed;
					self.data.presetSpeedValue = action.options.speed;

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();
				}
			}

			actions.speedPsetVariable = {
				name: 'Preset - Set Drive Speed (with variable)',
				options: [
					{
						type: 'textinput',
						label: 'Speed Setting (between 1-100)',
						id: 'speed',
						default: '100',
						useVariables: { local: true }
					},
				],
				callback: async (action, context) => {
					let recallSpeed = await context.parseVariablesInString(action.options.speed);
					//make sure it is in a valid range and is an integer
					recallSpeed = parseInt(recallSpeed);
					if (!isNaN(recallSpeed) && recallSpeed > 0 && recallSpeed <= 100) {
						self.presetRecallSpeed = recallSpeed;
						self.data.presetSpeedValue = recallSpeed;

						self.stopCustomTrace();
						self.checkVariables();
						self.checkFeedbacks();
					}
					else {
						self.log('info', 'Speed value must be between 1 and 100. Value entered: ' + recallSpeed);
					}
				}
			}
		}

		if (s.traces == true) {
			actions.customTrace = {
				name: 'Trace - Custom Trace',
				options: [
					{
						type: 'static-text',
						label: 'This action will put the PTZ into a custom trace loop depending on how it is configured below.',
						id: 'description',
					},
					{
						type: 'dropdown',
						label: 'Number of Presets',
						id: 'presetCount',
						default: 2,
						choices: [
							{ id: 2, label: '2'},
							{ id: 3, label: '3'},
							{ id: 4, label: '4'},
							{ id: 5, label: '5'},
						]
					},
					{
						type: 'textinput',
						label: 'Preset 1',
						id: 'preset1',
						default: '1',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 1
					},
					{
						type: 'textinput',
						label: 'Preset 1 Drive Time (seconds)',
						id: 'preset1_time',
						default: '30',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 1
					},
					{
						type: 'textinput',
						label: 'Preset 2',
						id: 'preset2',
						default: '2',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 2
					},
					{
						type: 'textinput',
						label: 'Preset 2 Drive Time (seconds)',
						id: 'preset2_time',
						default: '30',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 2
					},
					{
						type: 'textinput',
						label: 'Preset 3',
						id: 'preset3',
						default: '3',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 3
					},
					{
						type: 'textinput',
						label: 'Preset 3 Drive Time (seconds)',
						id: 'preset3_time',
						default: '30',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 3
					},
					{
						type: 'textinput',
						label: 'Preset 4',
						id: 'preset4',
						default: '4',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 4
					},
					{
						type: 'textinput',
						label: 'Preset 4 Drive Time (seconds)',
						id: 'preset4_time',
						default: '30',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 4
					},
					{
						type: 'textinput',
						label: 'Preset 5',
						id: 'preset5',
						default: '5',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 5
					},
					{
						type: 'textinput',
						label: 'Preset 5 Drive Time (seconds)',
						id: 'preset5_time',
						default: '30',
						useVariables: { local: true },
						isVisible: (options) => options.presetCount >= 5
					},
					{
						type: 'dropdown',
						label: 'Start Position',
						id: 'start_position',
						default: 1,
						choices: [
							{ id: 'first', label: 'First Preset'},
							{ id: 'last', label: 'Last Preset'},
						]
					},
					{
						type: 'checkbox',
						label: 'Move to Start Position at Max Speed before beginning sequence',
						id: 'move_to_start_max',
						default: true
					},
					{
						type: 'textinput',
						label: 'Delay before starting trace (seconds)',
						id: 'trace_delay',
						default: '2',
						useVariables: { local: true },
						isVisible: (options) => options.move_to_start_max == true
					},
					{
						type: 'checkbox',
						label: 'Loop Until Stopped Manually',
						id: 'loop',
						default: true
					},
					{
						type: 'dropdown',
						label: 'Loop Mode',
						id: 'loopmode',
						default: 'normal',
						choices: [
							{ id: 'normal', label: 'Normal'},
							{ id: 'pendulum', label: 'Pendulum'},
						],
						isVisible: (options) => options.loop == true
					},
					{
						type: 'textinput',
						label: 'Repeat Count',
						id: 'repeat_count',
						default: '1',
						useVariables: { local: true },
						isVisible: (options) => options.loop == false
					}
				],
				callback: async (action, context) => {
					let opt = action.options;

					let presetCount = parseInt(opt.presetCount);

					self.customTracePresetArray = [];

					for (let i = 1; i <= presetCount; i++) {
						let presetNumber = parseInt(await context.parseVariablesInString(opt['preset' + i]));

						if (isNaN(presetNumber) || presetNumber < 1 || presetNumber > 100) {
							self.log('info', `Preset ${i} must be a number between 1 and 100. Value entered: ${presetNumber}`);
							return;
						}

						let presetTime = parseInt(await context.parseVariablesInString(opt['preset' + i + '_time']));

						if (!isNaN(presetTime) && presetTime > 1 && presetTime <= 99) {
							presetTime = presetTime * 1000;
						}
						else {
							self.log('info', `Time value must be between 2 and 99. Value entered: ${presetTime}`);
							return;
						}

						self.customTracePresetArray.push({preset: presetNumber, time: presetTime});
					}

					let loop = opt.loop;
					let loopMode = opt.loopmode;

					let repeatCount = parseInt(await context.parseVariablesInString(opt.repeat_count));

					if (!loop) {
						self.customTraceLoopCount = repeatCount;
					}
					else {
						self.customTraceLoopCount = -1;
					}

					self.presetRecallMode = 'time';
					self.data.presetRecallMode = 'time';

					self.stopCustomTrace();

					self.log('debug', 'Custom Trace Loop Started');
					self.customTraceLoop = true;

					let position = 0; //start at the first preset by default
					let direction = 'forward'; //start at the position of the array and go forward

					if (opt.start_position == 'last') {
						position = self.customTracePresetArray.length - 1;

						if (opt.loopmode == 'pendulum') {
							direction = 'backward';
						}
					}

					delay = 0; //amount of time after action is pressed before starting trace

					self.log('info', `Starting Custom Trace with ${self.customTracePresetArray.length} presets.`);

					if (opt.move_to_start_max) {
						//go ahead and move to the start position without setting the drive time, then advance the position to the next preset in the array before beginning trace
						self.sendPTZ(self.ptzCommand, 'p=' + self.customTracePresetArray[position].preset);

						delay = parseInt(await context.parseVariablesInString(opt.trace_delay)); //give it time to get there before starting trace
						if (isNaN(delay)) {
							delay = 2;
						}
						delay = delay * 1000; //convert to ms

						if (direction == 'forward') {
							position++;
						}
						else {
							position--;
						}
					}

					self.customTraceLoopInterval = setTimeout(self.runCustomTrace.bind(self), delay, loop, loopMode, repeatCount, position, direction); //position is the index of the preset array

					self.checkFeedbacks();
				}
			};

			actions.stopCustomTrace = {
				name: 'Trace - Stop Custom Trace Loop',
				options: [],
				callback: async (action) => {
					self.stopCustomTrace();
					self.checkFeedbacks();
					self.log('debug', 'Custom Trace Loop Stopped');
				}
			};

			actions.tracePrepare = {
				name: 'Trace - Prepare',
				options: [
					{
						type: 'dropdown',
						label: 'Trace Number',
						id: 'trace',
						default: 1,
						choices: [
							{ id: 1, label: 'Trace 1'},
							{ id: 2, label: 'Trace 2'},
							{ id: 3, label: 'Trace 3'},
							{ id: 4, label: 'Trace 4'},
							{ id: 5, label: 'Trace 5'},
							{ id: 6, label: 'Trace 6'},
							{ id: 7, label: 'Trace 7'},
							{ id: 8, label: 'Trace 8'},
							{ id: 9, label: 'Trace 9'},
							{ id: 10, label: 'Trace 10'},
						],
					}
				],
				callback: async (action) => {
					let trace = action.options.trace;

					cmd = 'control?t=' + trace + '&cmd=prepare';

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();

					self.sendPTZ(self.traceCommand, cmd);
				}
			}

			actions.traceStart = {
				name: 'Trace - Start',
				options: [
					{
						type: 'dropdown',
						label: 'Trace Number',
						id: 'trace',
						default: 1,
						choices: [
							{ id: 1, label: 'Trace 1'},
							{ id: 2, label: 'Trace 2'},
							{ id: 3, label: 'Trace 3'},
							{ id: 4, label: 'Trace 4'},
							{ id: 5, label: 'Trace 5'},
							{ id: 6, label: 'Trace 6'},
							{ id: 7, label: 'Trace 7'},
							{ id: 8, label: 'Trace 8'},
							{ id: 9, label: 'Trace 9'},
							{ id: 10, label: 'Trace 10'},
						],
					}
				],
				callback: async (action) => {
					let trace = action.options.trace;

					cmd = 'control?t=' + trace + '&cmd=start';

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();

					self.sendPTZ(self.traceCommand, cmd);
				}
			}

			actions.traceStop = {
				name: 'Trace - Stop',
				options: [
					{
						type: 'dropdown',
						label: 'Trace Number',
						id: 'trace',
						default: 1,
						choices: [
							{ id: 1, label: 'Trace 1'},
							{ id: 2, label: 'Trace 2'},
							{ id: 3, label: 'Trace 3'},
							{ id: 4, label: 'Trace 4'},
							{ id: 5, label: 'Trace 5'},
							{ id: 6, label: 'Trace 6'},
							{ id: 7, label: 'Trace 7'},
							{ id: 8, label: 'Trace 8'},
							{ id: 9, label: 'Trace 9'},
							{ id: 10, label: 'Trace 10'},
						],
					}
				],
				callback: async (action) => {
					let trace = action.options.trace;

					cmd = 'control?t=' + trace + '&cmd=stop';

					self.stopCustomTrace();
					self.checkVariables();
					self.checkFeedbacks();

					self.sendPTZ(self.traceCommand, cmd);
				}
			}
		}

		if (self.config.enableTracking) {
			//build the auto tracking add on actions if enabled

			actions.tracking_autotracking_on = {
				name: 'Auto Tracking - Turn On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingEnable=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_autotracking_off = {
				name: 'Auto Tracking - Turn Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingEnable=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_autotracking_toggle = {
				name: 'Auto Tracking - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingEnable='
					if (self.data.trackingConfig && self.data.trackingConfig.trackingEnable) {
						if (self.data.trackingConfig.trackingEnable == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_autozoom_on = {
				name: 'Auto Tracking - Auto Zoom - Turn On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'autoZoomEnable=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_autozoom_off = {
				name: 'Auto Tracking - Auto Zoom - Turn Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'autoZoomEnable=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_autoZoom_toggle = {
				name: 'Auto Tracking - Auto Zoom - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'autoZoomEnable='
					if (self.data.trackingConfig && self.data.trackingConfig.autoZoomEnable) {
						if (self.data.trackingConfig.autoZoomEnable == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_setTrackingSensitivity = {
				name: 'Auto Tracking - Set Tracking Sensitivity',
				options: [
					{
						type: 'textinput',
						id: 'sensitivity',
						label: 'Sensitivity (1-10)',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let sensitivity = self.data.trackingConfig.sensitivity;

					if (sensitivity) {

						return {
							...action.options,
							sensitivity: sensitivity
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'
					let sensitivity = parseInt(await context.parseVariablesInString(action.options.sensitivity));
					//make sure it is a number and not nan
					if (isNaN(sensitivity) || sensitivity < 1 || sensitivity > 10) {
						self.log('error', 'Tracking Sensitivity must be a number from 1-10.')
						return;
					}

					let cmd = `sensitivity=${sensitivity}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_setTrackingSensitivity_increase = {
				name: 'Auto Tracking - Increase Tracking Sensitivity',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let sensitivity = parseInt(self.data.trackingConfig.sensitivity);
					//make sure it is a number and not nan
					if (isNaN(sensitivity)) {
						sensitivity = 10;
					}
					else {
						sensitivity++;
						if (sensitivity > 10) {
							sensitivity = 10;
						}
					}

					let cmd = `sensitivity=${sensitivity}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_setTrackingSensitivity_decrease = {
				name: 'Auto Tracking - Decrease Tracking Sensitivity',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let sensitivity = parseInt(self.data.trackingConfig.sensitivity);
					//make sure it is a number and not nan
					if (isNaN(sensitivity)) {
						sensitivity = 1;
					}
					else {
						sensitivity--;
						if (sensitivity < 1) {
							sensitivity = 1;
						}
					}

					let cmd = `sensitivity=${sensitivity}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_fixTilt_on = {
				name: 'Auto Tracking - Fix Tilt - Turn On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'tiltFixed=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_fixTilt_off = {
				name: 'Auto Tracking - Fix Tilt - Turn Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'tiltFixed=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_fixTilt_toggle = {
				name: 'Auto Tracking - Fix Tilt - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'tiltFixed='
					if (self.data.trackingConfig && self.data.trackingConfig.tiltFixed) {
						if (self.data.trackingConfig.tiltFixed == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_maintainPositionSetting = {
				name: 'Auto Tracking - Recovery Control',
				options: [
					{
						type: 'dropdown',
						id: 'recoveryControl',
						label: 'Recovery Control Setting',
						default: '0',
						choices: [
							{ id: '0', label: 'Maintain Position if Tracking is Lost' },
							{ id: '1', label: 'Return to Initial/Home Position' }
						]
					},
					{
						type: 'textinput',
						id: 'recoveryControlTime',
						label: 'Recovery Control Time (1 - 30 seconds)',
						default: 5,
						useVariables: { local: true },
						isVisible: (options) => options.recoveryControl == '1'
					}
				],
				callback: async (action, context) => {
					let base = 'update_config.cgi'
					let cmd = `recoveryControl=${action.options.recoveryControl}`
					self.sendTrackingCommand(base, cmd);

					if (action.options.recoveryControl == '1') {
						let recoveryControlTime = parseInt(await context.parseVariablesInString(action.options.recoveryControlTime));

						if (isNaN(recoveryControlTime) || recoveryControlTime < 1 || recoveryControlTime > 30) {
							self.log('error', 'Recovery Control Time must be a number from 1-30.')
							return;
						}

						cmd = `recoveryControlTime=${recoveryControlTime}`;
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_recoveryControlTime_increase = {
				name: 'Auto Tracking - Increase Recovery Control Time',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let recoveryControlTime = parseInt(self.data.trackingConfig.recoveryControlTime);
					//make sure it is a number and not nan
					if (isNaN(recoveryControlTime)) {
						recoveryControlTime = 30;
					}
					else {
						recoveryControlTime++;
						if (recoveryControlTime > 30) {
							recoveryControlTime = 30;
						}
					}

					let cmd = `recoveryControlTime=${recoveryControlTime}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_recoveryControlTime_decrease = {
				name: 'Auto Tracking - Decrease Recovery Control Time',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let recoveryControlTime = parseInt(self.data.trackingConfig.recoveryControlTime);
					//make sure it is a number and not nan
					if (isNaN(recoveryControlTime)) {
						recoveryControlTime = 1;
					}
					else {
						recoveryControlTime--;
						if (recoveryControlTime < 1) {
							recoveryControlTime = 1;
						}
					}

					let cmd = `recoveryControlTime=${recoveryControlTime}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_recoveryControl_toggle = {
				name: 'Auto Tracking - Recovery Control - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'recoveryControl='
					if (self.data.trackingConfig && self.data.trackingConfig.recoveryControl) {
						if (self.data.trackingConfig.recoveryControl == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_restarttracking_on = {
				name: 'Auto Tracking - Restart Tracking After Manual Operation - On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingRestartEnable=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_restarttracking_off = {
				name: 'Auto Tracking - Restart Tracking After Manual Operation - Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingRestartEnable=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_restartTracking_toggle = {
				name: 'Auto Tracking - Restart Tracking After Manual Operation - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingRestartEnable='
					if (self.data.trackingConfig && self.data.trackingConfig.trackingRestartEnable) {
						if (self.data.trackingConfig.trackingRestartEnable == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_setTrackingStartTime = {
				name: 'Auto Tracking - Set Tracking Start Time',
				options: [
					{
						type: 'textinput',
						id: 'trackingStartTime',
						label: 'Tracking Start Time (0-10)',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let trackingStartTime = self.data.trackingConfig.trackingStartTime;

					if (trackingStartTime) {

						return {
							...action.options,
							trackingStartTime: trackingStartTime
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'
					let trackingStartTime = parseInt(await context.parseVariablesInString(action.options.trackingStartTime));
					//make sure it is a number and not nan
					if (isNaN(trackingStartTime) || trackingStartTime < 0 || trackingStartTime > 10) {
						self.log('error', 'Tracking Start Time must be a number from 0-10.')
						return;
					}

					let cmd = `trackingStartTime=${trackingStartTime}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingStartTime_increase = {
				name: 'Auto Tracking - Increase Tracking Start Time',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let trackingStartTime = parseInt(self.data.trackingConfig.trackingStartTime);
					//make sure it is a number and not nan
					if (isNaN(trackingStartTime)) {
						trackingStartTime = 10;
					}
					else {
						trackingStartTime++;
						if (trackingStartTime > 10) {
							trackingStartTime = 10;
						}
					}

					let cmd = `trackingStartTime=${trackingStartTime}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingStartTime_decrease = {
				name: 'Auto Tracking - Decrease Tracking Start Time',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let trackingStartTime = parseInt(self.data.trackingConfig.trackingStartTime);
					//make sure it is a number and not nan
					if (isNaN(trackingStartTime)) {
						trackingStartTime = 0;
					}
					else {
						trackingStartTime--;
						if (trackingStartTime < 0) {
							trackingStartTime = 0;
						}
					}

					let cmd = `trackingStartTime=${trackingStartTime}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingRange_on = {
				name: 'Auto Tracking - Tracking Range (Visibility Limit) - On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'visibilityLimitEnable=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingRange_off = {
				name: 'Auto Tracking - Tracking Range (Visibility Limit) - Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'visibilityLimitEnable=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingRange_toggle = {
				name: 'Auto Tracking - Tracking Range (Visibility Limit) - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'visibilityLimitEnable='
					if (self.data.trackingConfig && self.data.trackingConfig.visibilityLimitEnable) {
						if (self.data.trackingConfig.visibilityLimitEnable == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_trackingRange = {
				name: 'Auto Tracking - Specify Tracking Range (Visibility Limit)',
				options: [
					{
						type: 'textinput',
						id: 'upper_x',
						label: 'Upper Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'upper_y',
						label: 'Upper Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'upper_z',
						label: 'Upper Limit Z',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'left_x',
						label: 'Left Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'left_y',
						label: 'Left Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'left_z',
						label: 'Left Limit Z',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'right_x',
						label: 'Right Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'right_y',
						label: 'Right Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'right_z',
						label: 'Right Limit Z',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'lower_x',
						label: 'Lower Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'lower_y',
						label: 'Lower Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'lower_z',
						label: 'Lower Limit Z',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let limitUpper = self.data.trackingConfig.visibilityLimitLower;
					let limitLeft = self.data.trackingConfig.visibilityLimitLeft;
					let limitRight = self.data.trackingConfig.visibilityLimitRight;
					let limitLower = self.data.trackingConfig.visibilityLimitLower;

					if (limitUpper && limitLeft && limitRight && limitLower) {
						limitUpper = limitUpper.split(':');
						limitLeft = limitLeft.split(':');
						limitRight = limitRight.split(':');
						limitLower = limitLower.split(':');

						return {
							...action.options,
							upper_x: limitUpper[0],
							upper_y: limitUpper[1],
							upper_z: limitUpper[2],
							left_x: limitLeft[0],
							left_y: limitLeft[1],
							left_z: limitLeft[2],
							right_x: limitRight[0],
							right_y: limitRight[1],
							right_z: limitRight[2],
							lower_x: limitLower[0],
							lower_y: limitLower[1],
							lower_z: limitLower[2]
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'

					let upper_x = parseInt(await context.parseVariablesInString(action.options.upper_x));
					let upper_y = parseInt(await context.parseVariablesInString(action.options.upper_y));
					let upper_z = parseInt(await context.parseVariablesInString(action.options.upper_z));

					let left_x = parseInt(await context.parseVariablesInString(action.options.left_x));
					let left_y = parseInt(await context.parseVariablesInString(action.options.left_y));
					let left_z = parseInt(await context.parseVariablesInString(action.options.left_z));

					let right_x = parseInt(await context.parseVariablesInString(action.options.right_x));
					let right_y = parseInt(await context.parseVariablesInString(action.options.right_y));
					let right_z = parseInt(await context.parseVariablesInString(action.options.right_z));

					let lower_x = parseInt(await context.parseVariablesInString(action.options.lower_x));
					let lower_y = parseInt(await context.parseVariablesInString(action.options.lower_y));
					let lower_z = parseInt(await context.parseVariablesInString(action.options.lower_z));

					//make sure it is a number and not nan
					if (isNaN(upper_x) || isNaN(upper_y) || isNaN(upper_z) || isNaN(left_x) || isNaN(left_y) || isNaN(left_z) || isNaN(right_x) || isNaN(right_y) || isNaN(right_z) || isNaN(lower_x) || isNaN(lower_y) || isNaN(lower_z)) {
						self.log('error', 'All values must be numbers.')
						return;
					}

					let cmd = `visibilityLimitUpper=${upper_x}:${upper_y}:${upper_z}&visibilityLimitLeft=${left_x}:${left_y}:${left_z}&visibilityLimitRight=${right_x}:${right_y}:${right_z}&visibilityLimitLower=${lower_x}:${lower_y}:${lower_z}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_visibilityLimit_upper = {
				name: 'Auto Tracking - Specify Tracking Range (Visibility Limit) Upper',
				options: [
					{
						type: 'textinput',
						id: 'x',
						label: 'Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'y',
						label: 'Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'z',
						label: 'Limit Z',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let limit = self.data.trackingConfig.visibilityLimitUpper;

					if (limit) {
						limit = limit.split(':');
						return {
							...action.options,
							x: limit[0],
							y: limit[1],
							z: limit[2]
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'

					let x = parseInt(await context.parseVariablesInString(action.options.x));
					let y = parseInt(await context.parseVariablesInString(action.options.y));
					let z = parseInt(await context.parseVariablesInString(action.options.z));

					//make sure it is a number and not nan
					if (isNaN(x) || isNaN(y) || isNaN(z)) {
						self.log('error', 'All values must be numbers.')
						return;
					}

					let cmd = `visibilityLimitUpper=${x}:${y}:${z}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_visibilityLimit_left = {
				name: 'Auto Tracking - Specify Tracking Range (Visibility Limit) Left',
				options: [
					{
						type: 'textinput',
						id: 'x',
						label: 'Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'y',
						label: 'Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'z',
						label: 'Limit Z',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let limit = self.data.trackingConfig.visibilityLimitLeft;

					if (limit) {
						limit = limit.split(':');
						return {
							...action.options,
							x: limit[0],
							y: limit[1],
							z: limit[2]
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'

					let x = parseInt(await context.parseVariablesInString(action.options.x));
					let y = parseInt(await context.parseVariablesInString(action.options.y));
					let z = parseInt(await context.parseVariablesInString(action.options.z));

					//make sure it is a number and not nan
					if (isNaN(x) || isNaN(y) || isNaN(z)) {
						self.log('error', 'All values must be numbers.')
						return;
					}

					let cmd = `visibilityLimitLeft=${x}:${y}:${z}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_visibilityLimit_right = {
				name: 'Auto Tracking - Specify Tracking Range (Visibility Limit) Right',
				options: [
					{
						type: 'textinput',
						id: 'x',
						label: 'Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'y',
						label: 'Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'z',
						label: 'Limit Z',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let limit = self.data.trackingConfig.visibilityLimitRight;

					if (limit) {
						limit = limit.split(':');
						return {
							...action.options,
							x: limit[0],
							y: limit[1],
							z: limit[2]
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'

					let x = parseInt(await context.parseVariablesInString(action.options.x));
					let y = parseInt(await context.parseVariablesInString(action.options.y));
					let z = parseInt(await context.parseVariablesInString(action.options.z));

					//make sure it is a number and not nan
					if (isNaN(x) || isNaN(y) || isNaN(z)) {
						self.log('error', 'All values must be numbers.')
						return;
					}

					let cmd = `visibilityLimitRight=${x}:${y}:${z}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_visibilityLimit_lower = {
				name: 'Auto Tracking - Specify Tracking Range (Visibility Limit) Lower',
				options: [
					{
						type: 'textinput',
						id: 'x',
						label: 'Limit X',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'y',
						label: 'Limit Y',
						default: 5,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'z',
						label: 'Limit Z',
						default: 5,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let limit = self.data.trackingConfig.visibilityLimitLower;

					if (limit) {
						limit = limit.split(':');
						return {
							...action.options,
							x: limit[0],
							y: limit[1],
							z: limit[2]
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi'

					let x = parseInt(await context.parseVariablesInString(action.options.x));
					let y = parseInt(await context.parseVariablesInString(action.options.y));
					let z = parseInt(await context.parseVariablesInString(action.options.z));

					//make sure it is a number and not nan
					if (isNaN(x) || isNaN(y) || isNaN(z)) {
						self.log('error', 'All values must be numbers.')
						return;
					}

					let cmd = `visibilityLimitLower=${x}:${y}:${z}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_visibilityLimit_upper_view = {
				name: 'Auto Tracking - View Tracking Range (Visibility Limit) Upper',
				options: [],
				callback: async (action) => {
					let base = 'control.cgi'

					let limit = self.data.trackingConfig.visibilityLimitUpper;
					if (limit) {
						limit = limit.split(':');

						let x = limit[0];
						let y = limit[1];
						let z = limit[2];

						let cmd = `pan=${x}&tilt=${y}&zoom=${z}`
						self.sendPTZ(self.ptzCommand, cmd);
					}
				}
			}

			actions.tracking_visibilityLimit_left_view = {
				name: 'Auto Tracking - View Tracking Range (Visibility Limit) Left',
				options: [],
				callback: async (action) => {
					let base = 'control.cgi'

					let limit = self.data.trackingConfig.visibilityLimitLeft;
					if (limit) {
						limit = limit.split(':');

						let x = limit[0];
						let y = limit[1];
						let z = limit[2];

						let cmd = `pan=${x}&tilt=${y}&zoom=${z}`
						self.sendPTZ(self.ptzCommand, cmd);
					}
				}
			}

			actions.tracking_visibilityLimit_right_view = {
				name: 'Auto Tracking - View Tracking Range (Visibility Limit) Right',
				options: [],
				callback: async (action) => {
					let base = 'control.cgi'

					let limit = self.data.trackingConfig.visibilityLimitRight;
					if (limit) {
						limit = limit.split(':');

						let x = limit[0];
						let y = limit[1];
						let z = limit[2];

						let cmd = `pan=${x}&tilt=${y}&zoom=${z}`
						self.sendPTZ(self.ptzCommand, cmd);
					}
				}
			}

			actions.tracking_visibilityLimit_lower_view = {
				name: 'Auto Tracking - View Tracking Range (Visibility Limit) Lower',
				options: [],
				callback: async (action) => {
					let base = 'control.cgi'

					let limit = self.data.trackingConfig.visibilityLimitLower;
					if (limit) {
						limit = limit.split(':');

						let x = limit[0];
						let y = limit[1];
						let z = limit[2];

						let cmd = `pan=${x}&tilt=${y}&zoom=${z}`
						self.sendPTZ(self.ptzCommand, cmd);
					}
				}
			}

			actions.tracking_setinitialtracking_current = {
				name: 'Auto Tracking - Set Initial Tracking Position to Current Camera Position',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi';
					if (self.data.trackingInformation && self.data.trackingInformation.camera_ptz_info !== undefined) {
						let currentPosition = self.data.trackingInformation.camera_ptz_info;
						let homePosition = currentPosition.pan_pos.slice(0, -1) + ':' + currentPosition.tilt_pos.slice(0, -1) + ':' + currentPosition.zoom_pos.slice(0, -1);
						let cmd = `homePosition=${homePosition}`
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_setinitialtracking_set = {
				name: 'Auto Tracking - Set Initial Tracking Position to X, Y, Z',
				options: [
					{
						type: 'textinput',
						id: 'x',
						label: 'X',
						default: 0,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'y',
						label: 'Y',
						default: 0,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'z',
						label: 'Z',
						default: 0,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let currentPosition = self.data.trackingInformation.camera_ptz_info;

					if (currentPosition) {
						return {
							...action.options,
							x: currentPosition.pan_pos.slice(0, -1),
							y: currentPosition.tilt_pos.slice(0, -1),
							z: currentPosition.zoom_pos.slice(0, -1)
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi';
					let currentPosition = {};
					currentPosition.x = parseInt(await context.parseVariablesInString(action.options.x));
					currentPosition.y = parseInt(await context.parseVariablesInString(action.options.y));
					currentPosition.z = parseInt(await context.parseVariablesInString(action.options.z));

					//make sure it is a number and not nan
					if (isNaN(currentPosition.x) || isNaN(currentPosition.y) || isNaN(currentPosition.z)) {
						self.log('error', 'X, Y, and Z must be numbers.')
						return;
					}

					let homePosition = currentPosition.x + ':' + currentPosition.y + ':' + currentPosition.z;
					let cmd = `homePosition=${homePosition}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingTargetAutoSelect_on = {
				name: 'Auto Tracking - Tracking Target Auto Select - On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'targetSelection=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingTargetAutoSelect_off = {
				name: 'Auto Tracking - Tracking Target Auto Select - Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'targetSelection=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_trackingTargetAutoSelect_toggle = {
				name: 'Auto Tracking - Tracking Target Auto Select - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'targetSelection='
					if (self.data.trackingConfig && self.data.trackingConfig.targetSelection) {
						if (self.data.trackingConfig.targetSelection == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_silhouette_on = {
				name: 'Auto Tracking - Silhouette - On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'zoomControlEnable=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_silhouette_off = {
				name: 'Auto Tracking - Silhouette - Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'zoomControlEnable=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_silhouette_toggle = {
				name: 'Auto Tracking - Silhouette - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'zoomControlEnable='
					if (self.data.trackingConfig && self.data.trackingConfig.zoomControlEnable) {
						if (self.data.trackingConfig.zoomControlEnable == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

			actions.tracking_silhouettePosition = {
				name: 'Auto Tracking - Set Display Position (Silhouette Position)',
				options: [
					{
						type: 'textinput',
						id: 'x',
						label: 'X',
						default: 0,
						useVariables: { local: true }
					},
					{
						type: 'textinput',
						id: 'y',
						label: 'Y',
						default: 0,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let targetPosition = self.data.trackingConfig.targetPosition;

					if (targetPosition) {
						targetPosition =  targetPosition.split(':');
						return {
							...action.options,
							x: targetPosition[0],
							y: targetPosition[1]
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi';

					let x = parseInt(await context.parseVariablesInString(action.options.x));
					let y = parseInt(await context.parseVariablesInString(action.options.y));

					//make sure it is a number and not nan
					if (isNaN(x) || isNaN(y)) {
						self.log('error', 'X and Y must be numbers.')
						return;
					}

					let targetPosition = x + ':' + y;
					let cmd = `targetPosition=${targetPosition}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_silhouetteSize = {
				name: 'Auto Tracking - Set Display Size (Silhouette Size)',
				options: [
					{
						type: 'textinput',
						id: 'value',
						label: 'Value (1-5)',
						default: 1,
						useVariables: { local: true }
					}
				],
				learn: (action) => {
					let targetSizeLevel = self.data.trackingConfig.targetSizeLevel;

					if (targetSizeLevel) {
						return {
							...action.options,
							value: targetSizeLevel
						}
					}
					else {
						return undefined
					}
				},
				callback: async (action, context) => {
					let base = 'update_config.cgi';

					let value = parseInt(await context.parseVariablesInString(action.options.value));

					//make sure it is a number and not nan, and 1-5
					if (isNaN(value) || value < 1 || value > 5) {
						self.log('error', 'Value must be a number between 1-5.')
						return;
					}

					let cmd = `targetSizeLevel=${value}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_silhouetteSize_increase = {
				name: 'Auto Tracking - Increase Display Size (Silhouette Size)',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let targetSizeLevel = parseInt(self.data.trackingConfig.targetSizeLevel);
					//make sure it is a number and not nan
					if (isNaN(targetSizeLevel)) {
						targetSizeLevel = 5;
					}
					else {
						targetSizeLevel++;
						if (targetSizeLevel > 5) {
							targetSizeLevel = 5;
						}
					}

					let cmd = `targetSizeLevel=${targetSizeLevel}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_silhouetteSize_decrease = {
				name: 'Auto Tracking - Decrease Display Size (Silhouette Size)',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let targetSizeLevel = parseInt(self.data.trackingConfig.targetSizeLevel);
					//make sure it is a number and not nan
					if (isNaN(targetSizeLevel)) {
						targetSizeLevel = 1;
					}
					else {
						targetSizeLevel--;
						if (targetSizeLevel < 1) {
							targetSizeLevel = 1;
						}
					}

					let cmd = `targetSizeLevel=${targetSizeLevel}`
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_panTiltHalting_on = {
				name: 'Auto Tracking - Pan/Tilt Halting Area - On',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingDisableAreaEnable=1'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_panTiltHalting_off = {
				name: 'Auto Tracking - Pan/Tilt Halting Area - Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingDisableAreaEnable=0'
					self.sendTrackingCommand(base, cmd);
				}
			}

			actions.tracking_panTiltHalting_toggle = {
				name: 'Auto Tracking - Pan/Tilt Halting Area - Toggle On/Off',
				options: [],
				callback: async (action) => {
					let base = 'update_config.cgi'
					let cmd = 'trackingDisableAreaEnable='
					if (self.data.trackingConfig && self.data.trackingConfig.trackingDisableAreaEnable) {
						if (self.data.trackingConfig.trackingDisableAreaEnable == '1') {
							cmd += '0'
						}
						else {
							cmd += '1'
						}
						self.sendTrackingCommand(base, cmd);
					}
				}
			}

		}

		self.setActionDefinitions(actions);
	}
}
