const { combineRgb } = require('@companion-module/base')

const { MODELS, SERIES_SPECS } = require('./models.js')
const c = require('./choices.js')

module.exports = {
	initFeedbacks: function () {
		let self = this;

		let feedbacks = {}
		let SERIES = {}

		// Set the model and series selected, if in auto, detect what model is connected
		if (self.config.model === 'Auto') {
			self.data.model = self.data.modelDetected
		} else {
			self.data.model = self.config.model
		}

		self.data.series = self.resolveSeries(self.data.model)

		// Find the specific commands for a given series
		SERIES = self.seriesSpec(self.data.series)

		const foregroundColor = combineRgb(255, 255, 255) // White
		const backgroundColorRed = combineRgb(255, 0, 0) // Red
		const backgroundColorGreen = combineRgb(0, 255, 0) // Green
		const backgroundColorOrange = combineRgb(255, 102, 0) // Orange

		if (SERIES.feedbacks.powerState == true) {
			feedbacks.powerState = {
				type: 'boolean',
				name: 'System - Power State',
				description: 'Indicate if Camera is in Idle Mode or in Standby Mode',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: 'idle',
						choices: [
							{ id: 'idle', label: 'Idle' },
							{ id: 'switch_idle', label: 'Switch Idle' },
							{ id: 'standby', label: 'Standby' },
							{ id: 'switch_standby', label: 'Switch Standby' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options

					if (self.data.powerState === opt.option) {
						return true
					}

					return false
				},
			}
		}

		if (SERIES.feedbacks.tallyProgram == true) {
			feedbacks.tallyProgram = {
				type: 'boolean',
				name: 'System - Program Tally State',
				description: 'Indicate if Program Tally is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'OFF' },
							{ id: '1', label: 'ON' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.tallyProgram === 'off') {
								return true
							}
							break
						case '1':
							if (self.data.tallyProgram === 'on') {
								return true
							}
							break
						default:
							break
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.tallyPreview == true) {
			feedbacks.tallyPreview = {
				type: 'boolean',
				name: 'System - Preview Tally State',
				description: 'Indicate if Preview Tally is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorGreen,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'OFF' },
							{ id: '1', label: 'ON' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.tallyPreview === 'off') {
								return true
							}
							break
						case '1':
							if (self.data.tallyPreview === 'on') {
								return true
							}
							break
						default:
							break
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.digitalZoom == true) {
			feedbacks.digitalZoom = {
				type: 'boolean',
				name: 'System - Digital Zoom State',
				description: 'Indicate if Digital Zoom is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.digitalZoom === 'off') {
								return true
							}
							break
						case '1':
							if (self.data.digitalZoom === 'dzoom') {
								return true
							}
							break
						default:
							break
					}
					return false
				}
			}
		}

		//A generic escape hatch to match the Send Custom Command action: the
		//camera reports far more in info.cgi than the module has dedicated
		//feedbacks for, and requests for one more of them keep arriving (#68
		//wanted crop output). This covers any of them without a code change.
		feedbacks.customParameter = {
			type: 'boolean',
			name: 'Custom - Parameter Matches Value',
			description: 'Compare any parameter reported by the camera against a value',
			defaultStyle: {
				color: foregroundColor,
				bgcolor: backgroundColorRed,
			},
			options: [
				{
					type: 'textinput',
					label: 'Parameter',
					id: 'parameter',
					default: '',
					tooltip: 'The parameter name as info.cgi reports it, for example k.output2.crop',
				},
				{
					type: 'textinput',
					label: 'Value',
					id: 'value',
					default: '',
					tooltip: 'Matches when the camera reports this value for the parameter above',
				}
			],
			callback: function (feedback, bank) {
				let opt = feedback.options

				if (!opt.parameter) {
					return false
				}

				const current = self.parameterValue(opt.parameter)

				if (current === undefined) {
					return false
				}

				return String(current) === String(opt.value).trim()
			}
		}

		if (SERIES.feedbacks.digitalMagnification == true && SERIES.actions.digitalMagnification) {
			feedbacks.digitalMagnification = {
				type: 'boolean',
				name: 'System - Digital Magnification State',
				description: 'Indicate if Digital Magnification is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.digitalZoom === 'off') {
								return true
							}
							break
						case '1':
							if (self.data.digitalZoom === 'mag') {
								return true
							}
							break
						default:
							break
					}
					return false
				}
			}

			feedbacks.digitalMagnificationValue = {
				type: 'boolean',
				name: 'Zoom - Digital Magnification Value',
				description: 'Indicate if in the selected Digital Magnification Value',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: SERIES.actions.digitalMagnification.dropdown[0].id,
						choices: SERIES.actions.digitalMagnification.dropdown
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					//opt.option
					if (self.data.digitalMagnificationValue === opt.option) {
						return true
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.imageStabilization == true) {
			const poweredIS = ['CR-N300', 'CR-N500'].includes(SERIES.id)
			feedbacks.imageStabilization = {
				type: 'boolean',
				name: 'System - Image Stabilization State',
				description: 'Indicate the reported Image Stabilization mode',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: poweredIS ? 'Standard' : 'On' },
							...(poweredIS ? [{ id: '2', label: 'Powered' }] : []),
						]
					}
				],
				callback: function (feedback) {
					const mode = String(feedback.options.option)
					const expected = mode === '0' ? 'off' : mode === '1' ? 'on1' : mode === '2' && poweredIS ? 'on2' : null
					return expected !== null && self.data.imageStabilization === expected
				}
			}
		}

		if (SERIES.feedbacks.autoFocusMode == true) {
			feedbacks.autoFocus = {
				type: 'boolean',
				name: 'Lens - Auto Focus State',
				description: 'Indicate if Auto focus is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Manual' },
							{ id: '1', label: 'Auto' },
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.autoFocusMode === 'manual') {
								return true
							}
							break
						case '1':
							if (self.data.autoFocusMode === 'auto') {
								return true
							}
							break
						default:
							break
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.exposureShootingMode == true) {
			feedbacks.exposureShootingMode = {
				type: 'boolean',
				name: 'Exposure - Shooting Mode',
				description: 'Indicate if in the selected Exposure Shooting Mode',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: SERIES.actions.exposureShootingMode.dropdown[0].id,
						choices: SERIES.actions.exposureShootingMode.dropdown
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					//opt.option
					if (self.data.exposureShootingMode === opt.option) {
						return true
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.exposureMode == true) {
			feedbacks.exposureMode = {
				type: 'boolean',
				name: 'Exposure - Mode',
				description: 'Indicate if in the selected Exposure Mode',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: SERIES.actions.exposureMode.dropdown[0].id,
						choices: SERIES.actions.exposureMode.dropdown
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					//opt.option
					if ((self.data.exposureShootingMode === 'manual') && (self.data.exposureMode === opt.option)) {
						return true
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.autoShutterMode == true) {
			feedbacks.autoShutter = {
				type: 'boolean',
				name: 'Lens - Auto Shutter State',
				description: 'Indicate if Auto Shutter is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Manual' },
							{ id: '1', label: 'Auto' },
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.shutterMode === 'speed') {
								return true
							}
							break
						case '1':
							if (self.data.shutterMode === 'auto') {
								return true
							}
							break
						default:
							break
					}
					return false
				},
			}
		}

		if (SERIES.feedbacks.autoIrisMode == true) {
			feedbacks.autoIris = {
				type: 'boolean',
				name: 'Lens - Auto Iris State',
				description: 'Indicate if Auto iris is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Manual' },
							{ id: '1', label: 'Auto' },
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.irisMode === 'manual') {
								return true
							}
							break
						case '1':
							if (self.data.irisMode === 'auto') {
								return true
							}
							break
						default:
							break
					}
					return false
				},
			}
		}

		if (SERIES.feedbacks.autoGainMode == true) {
			feedbacks.autoGain = {
				type: 'boolean',
				name: 'Exposure - Auto Gain State',
				description: 'Indicate if Auto Gain is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Manual' },
							{ id: '1', label: 'Auto' },
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.gainMode === 'manual') {
								return true
							}
							break
						case '1':
							if (self.data.gainMode === 'auto') {
								return true
							}
							break
						default:
							break
					}
					return false
				},
			}
		}

		if (SERIES.feedbacks.whitebalanceMode == true) {
			feedbacks.whitebalanceMode = {
				type: 'boolean',
				name: 'White Balance - Mode',
				description: 'Indicate if in the selected White Balance Mode',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: SERIES.actions.whitebalanceMode.dropdown[0].id,
						choices: SERIES.actions.whitebalanceMode.dropdown
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					//opt.option
					if (self.data.whitebalanceMode === opt.option) {
						return true
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.colorBars == true) {
			feedbacks.colorBars = {
				type: 'boolean',
				name: 'Other - Color Bars State',
				description: 'Indicate if Color Bars is ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'OFF' },
							{ id: '1', label: 'ON' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options
					switch (opt.option) {
						case '0':
							if (self.data.colorBars === 'off') {
								return true
							}
							break
						case '1':
							if (self.data.colorBars === 'on') {
								return true
							}
							break
						default:
							break
					}
					return false
				}
			}
		}

		if (SERIES.feedbacks.presetLastUsed == true) {
			feedbacks.lastUsedPset = {
				type: 'boolean',
				name: 'Preset - Last Used',
				description: 'Indicate what preset was last recalled on the camera',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'checkbox',
						label: 'Use variables as Preset Number',
						id: 'use_variables',
						default: false
					},
					{
						type: 'dropdown',
						label: 'Select Preset',
						id: 'preset',
						default: 1,
						choices: c.CHOICES_PRESETS(),
						isVisible: (options) => !options['use_variables'],
					},
					{
						type: 'textinput',
						label: 'Preset Number',
						id: 'preset_v',
						default: '1',
						tooltip: 'A variable holding the preset number. Local variables are supported.',
						useVariables: { local: true },
						isVisible: (options) => !!options['use_variables'],
					}
				],
				//async so the variable resolves through the feedback's own context,
				//which is also what registers the dependency -- the feedback
				//re-evaluates when the variable changes
				callback: async function (feedback, context) {
					let opt = feedback.options
					let preset = opt.preset

					if (opt.use_variables) {
						preset = await context.parseVariablesInString(opt.preset_v)
					}

					return self.data.presetLastUsed == preset
				}
			}
		}

		if (SERIES.feedbacks.presetRecallMode == true) {
			feedbacks.recallModePset = {
				type: 'boolean',
				name: 'Preset - Recall Mode',
				description: 'Indicate what preset mode is curently selected on the camera',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Select Mode',
						id: 'option',
						default: 'normal',
						choices: [
							{ id: 'normal', label: 'Normal Mode' },
							{ id: 'time', label: 'Time Mode' },
							{ id: 'speed', label: 'Speed Mode' }
						]
					}
				],
				callback: function (feedback, bank) {
					let opt = feedback.options

					if (self.data.presetRecallMode === opt.option) {
						return true
					}
					return false
				}
			}
		}

		if (SERIES.actions.presets == true) {
			feedbacks.savePresetOption = {
				type: 'boolean',
				name: 'Preset - Save Option State',
				description: 'Indicate whether a Save Preset option is currently ON or OFF',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorGreen,
				},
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
						label: 'Indicate in X State',
						id: 'state',
						default: '1',
						choices: [
							{ id: '0', label: 'OFF' },
							{ id: '1', label: 'ON' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options

					//"All Options" is only ON when every one of them is
					let on = (opt.option === 'all')
						? c.SAVE_PRESET_OPTIONS.every((option) => self.data.savePresetOptions[option.key] == true)
						: self.data.savePresetOptions[opt.option] == true;

					return (opt.state === '1') ? on : !on;
				}
			}
		}

		feedbacks.customTraceLoop = {
			type: 'boolean',
			name: 'Custom Trace is Running',
			description: 'Indicate that a custom trace loop is currently running',
			defaultStyle: {
				color: foregroundColor,
				bgcolor: backgroundColorRed,
			},
			options: [],
			callback: function (feedback, bank) {
				let opt = feedback.options

				if (self.customTraceLoop == true) {
					return true
				}
				return false
			}
		}

		if (self.config.enableTracking) {
			//build the auto tracking add on feedbacks if enabled
			feedbacks.tracking_autotracking = {
				type: 'boolean',
				name: 'Auto Tracking - Auto Tracking is in X State',
				description: 'Indicate if Auto Tracking is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.trackingEnable) {
						if (self.data.trackingConfig.trackingEnable == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_status = {
				type: 'boolean',
				name: 'Auto Tracking - Tracking Status is X',
				description: 'Indicate if the Auto Tracking Status (track_info) is X',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '3',
						choices: c.CHOICES_TRACKING_STATUS,
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					let trackingInfo = self.data.trackingInformation && self.data.trackingInformation.tracking_info;
					if (trackingInfo && trackingInfo.track_status !== undefined) {
						if (trackingInfo.track_status == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_autoZoom = {
				type: 'boolean',
				name: 'Auto Tracking - Auto Zoom is in X State',
				description: 'Indicate if Auto Zoom is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.autoZoomEnable) {
						if (self.data.trackingConfig.autoZoomEnable == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_fixTilt = {
				type: 'boolean',
				name: 'Auto Tracking - Fix Tilt is in X State',
				description: 'Indicate if Fix Tilt is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.tiltFixed) {
						if (self.data.trackingConfig.tiltFixed == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_maintainPosition = {
				type: 'boolean',
				name: 'Auto Tracking - Maintain Position is in X State',
				description: 'Indicate if Maintain Position is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Maintain Position if Tracking is Lost' },
							{ id: '1', label: 'Return to Initial/Home Position' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.recoveryControl) {
						if (self.data.trackingConfig.recoveryControl == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_restartTracking = {
				type: 'boolean',
				name: 'Auto Tracking - Restart Tracking is in X State',
				description: 'Indicate if Restart Tracking is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.trackingRestartEnable) {
						if (self.data.trackingConfig.trackingRestartEnable == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_targetAutoSelect = {
				type: 'boolean',
				name: 'Auto Tracking - Target Auto Select is in X State',
				description: 'Indicate if Target Auto Select (Visibility Limit) is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.targetSelection) {
						if (self.data.trackingConfig.targetSelection == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_silhouette = {
				type: 'boolean',
				name: 'Auto Tracking - Silhouette is in X State',
				description: 'Indicate if Silhouette (Visibility Limit) is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.zoomControlEnable) {
						if (self.data.trackingConfig.zoomControlEnable == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_visibilityLimit = {
				type: 'boolean',
				name: 'Auto Tracking - Tracking Range (Visibility Limit) is in X State',
				description: 'Indicate if Tracking Range (Visibility Limit) is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.visibilityLimitEnable) {
						if (self.data.trackingConfig.visibilityLimitEnable == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.tracking_panTiltHaltArea = {
				type: 'boolean',
				name: 'Auto Tracking - Pan/Tilt Halting Area is in X State',
				description: 'Indicate if Pan/Tilt Halting Area (Visibility Limit) is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: '1',
						choices: [
							{ id: '0', label: 'Off' },
							{ id: '1', label: 'On' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.trackingConfig && self.data.trackingConfig.trackingDisableAreaEnable) {
						if (self.data.trackingConfig.trackingDisableAreaEnable == opt.option) {
							return true
						}
					}

					return false
				},
			}

			feedbacks.platformStatus = {
				type: 'boolean',
				name: 'Platform Status is in X State',
				description: 'Indicate if Platform Status is in X State',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: 'initialized',
						choices: [
							{ id: 'unitialize', label: 'Uninitialized' },
							{ id: 'initialized', label: 'Initialized' },
						],
					},
				],
				callback: function (feedback, bank) {
					let opt = feedback.options;

					if (self.data.platformStatus) {
						if (self.data.platformStatus == opt.option) {
							return true
						}
					}

					return false
				},
			}
		}

		if (SERIES.feedbacks.recording == true) {
			feedbacks.recording = {
				type: 'boolean',
				name: 'Recording - Status',
				description: 'Indicate if the camera is recording',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: 'rec',
						choices: c.CHOICES_RECORD_STATUS,
					},
				],
				callback: function (feedback) {
					return self.data.recordStatus === feedback.options.option
				},
			}

			let cards = [{ id: '1', label: 'Card A' }]
			if (SERIES.variables.recordingCardB == true) {
				cards.push({ id: '2', label: 'Card B' })
			}

			feedbacks.recordingMedia = {
				type: 'boolean',
				name: 'Recording - Card Status',
				description: 'Indicate if a card can be recorded to',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Card',
						id: 'card',
						default: '1',
						choices: cards,
					},
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: 'unrecordable',
						choices: c.CHOICES_MEDIA_STATUS,
					},
				],
				callback: function (feedback) {
					return self.data[`media${feedback.options.card}Status`] === feedback.options.option
				},
			}
		}

		if (SERIES.feedbacks.mediaMode == true) {
			feedbacks.mediaMode = {
				type: 'boolean',
				name: 'System - Operating Mode',
				description: 'Indicate if the camera is in camera mode, media (playback) mode or standby',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorOrange,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: 'media',
						choices: c.CHOICES_OPERATING_MODE,
					},
				],
				callback: function (feedback) {
					return self.data.operatingMode === feedback.options.option
				},
			}

			feedbacks.playbackStatus = {
				type: 'boolean',
				name: 'Playback - Status',
				description: 'Indicate the playback state while the camera is in media mode',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorGreen,
				},
				options: [
					{
						type: 'dropdown',
						label: 'Indicate in X State',
						id: 'option',
						default: 'playback',
						choices: c.CHOICES_PLAYBACK_STATUS,
					},
				],
				callback: function (feedback) {
					return self.data.operatingMode === 'media' && self.data.playbackStatus === feedback.options.option
				},
			}
		}

		if (SERIES.feedbacks.crop == true) {
			const cropOutputs = self.cropOutputChoices()

			feedbacks.cropOutputSource = {
				type: 'boolean',
				name: 'Crop - Output Source',
				description: 'Indicate if an output is showing a given crop area',
				defaultStyle: {
					color: foregroundColor,
					bgcolor: backgroundColorRed,
				},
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
						default: 'crop1',
						choices: self.cropSourceChoices(),
					},
				],
				callback: function (feedback) {
					const output = self.data.cropOutputs[feedback.options.output]
					return output !== undefined && output.source === feedback.options.source
				},
			}
		}

		self.setFeedbackDefinitions(feedbacks);
	}
}
