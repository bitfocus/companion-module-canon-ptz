let { MODELS, SERIES_SPECS } = require('./models.js')
const c = require('./choices.js')

module.exports = {
	//resolve a raw protocol value to the friendly label from its action's dropdown,
	//falling back to the raw value when the camera reports something unlisted
	labelFor: function (spec, value) {
		if (spec && spec.dropdown) {
			let choice = spec.dropdown.find((CHOICE) => CHOICE.id == value);
			if (choice) {
				return choice.label;
			}
		}
		return value;
	},

	initVariables: function () {
		let self = this;

		let variables = []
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

		variables.push({ variableId: 'series', name: 'Camera Series' })
		variables.push({ variableId: 'model', name: 'Model of Camera' })

		variables.push({ variableId: 'cameraIP', name: 'Camera IP' })
		variables.push({ variableId: 'cameraIPLastOctet', name: 'Camera IP Last Octet' })

		//System
		if (SERIES.variables.powerState == true) {
			variables.push({ variableId: 'powerState', name: 'Power State Idle/Standby' })
		}
		if (SERIES.variables.cameraName == true) {
			variables.push({ variableId: 'cameraName', name: 'Camera Name' })
		}
		if (SERIES.variables.tallyProgram == true) {
			variables.push({ variableId: 'tallyProgram', name: 'Tally Program ON/OFF' })
		}
		if (SERIES.variables.tallyPreview == true) {
			variables.push({ variableId: 'tallyPreview', name: 'Tally Preview ON/OFF' })
		}
		if (SERIES.variables.digitalZoom == true) {
			variables.push({ variableId: 'digitalZoom', name: 'Digital Zoom ON/OFF' })
		}
		if (SERIES.variables.digitalMagnificationValue == true) {
			variables.push({ variableId: 'digitalMagnificationValue', name: 'Digital Magnification Value' })
		}
		if (SERIES.variables.imageStabilization == true) {
			variables.push({ variableId: 'imageStabilization', name: 'Image Stabilization ON/OFF' })
		}
		if (SERIES.variables.firmwareVersion == true) {
			variables.push({ variableId: 'firmwareVersion', name: 'Firmware Version' })
		}
		if (SERIES.variables.protocolVersion == true) {
			variables.push({ variableId: 'protocolVersion', name: 'Protocol Version' })
		}
		if (SERIES.variables.macAddress == true) {
			variables.push({ variableId: 'macAddress', name: 'MAC Address' })
		}

		//Zoom/Focus
		if (SERIES.variables.zoomSpeed == true) {
			variables.push({ variableId: 'zoomSpeed', name: 'Zoom Speed' })
		}
		if (SERIES.variables.zoomValue == true) {
			variables.push({ variableId: 'zoomValue', name: 'Zoom Value' })
		}
		if (SERIES.variables.focusSpeed == true) {
			variables.push({ variableId: 'focusSpeed', name: 'Focus Speed' })
		}
		if (SERIES.variables.focusValue == true) {
			variables.push({ variableId: 'focusValue', name: 'Focus Value' })
		}
		if (SERIES.variables.autoFocusMode == true) {
			variables.push({ variableId: 'autoFocusMode', name: 'Auto Focus Mode' })
		}

		//Pan/Tilt
		if (SERIES.variables.panTiltSpeedValue == true) {
			variables.push({ variableId: 'panTiltSpeedValue', name: 'Pan/Tilt Speed Value' })
		}

		//Exposure
		if (SERIES.variables.exposureMode == true) {
			variables.push({ variableId: 'exposureShootingMode', name: 'Exposure Shooting Mode' })
			variables.push({ variableId: 'exposureMode', name: 'Exposure Mode' })
		}
		if (SERIES.variables.ae == true) {
			variables.push({ variableId: 'aeGainLimitMax', name: 'AE Gain Limit Max' })
			variables.push({ variableId: 'aeGainLimitMaxMin', name: 'AE Gain Limit Max Min' })
			variables.push({ variableId: 'aeGainLimitMaxMax', name: 'AE Gain Limit Max Max' })
			variables.push({ variableId: 'aeBrightness', name: 'AE Brightness' })
			variables.push({ variableId: 'aePhotometry', name: 'AE Photometry' })
			variables.push({ variableId: 'aeFlickerReduct', name: 'AE Flicker Reduct' })
			variables.push({ variableId: 'aeResp', name: 'AE Resp' })
		}
		if (SERIES.variables.shutterMode == true) {
			variables.push({ variableId: 'shutterMode', name: 'Shutter Mode' })
		}
		if (SERIES.variables.shutterValue == true) {
			variables.push({ variableId: 'shutterValue', name: 'Shutter Value' })
		}
		if (SERIES.variables.irisMode == true) {
			variables.push({ variableId: 'irisMode', name: 'Iris Mode' })
		}
		if (SERIES.variables.irisValue == true) {
			variables.push({ variableId: 'irisValue', name: 'Iris Value' })
		}
		if (SERIES.variables.gainMode == true) {
			variables.push({ variableId: 'gainMode', name: 'Gain Mode' })
		}
		if (SERIES.variables.gainValue == true) {
			variables.push({ variableId: 'gainValue', name: 'Gain Value' })
		}
		if (SERIES.variables.ndfilterValue == true) {
			variables.push({ variableId: 'ndfilterValue', name: 'Neutral Density Value' })
		}
		if (SERIES.variables.ndMode == true) {
			variables.push({ variableId: 'ndMode', name: 'Neutral Density Mode' })
		}
		if (SERIES.variables.sceneMode == true) {
			variables.push({ variableId: 'sceneMode', name: 'Scene Mode' })
		}
		if (SERIES.variables.gainIncrement == true) {
			variables.push({ variableId: 'gainIncrement', name: 'Gain Increment' })
		}
		if (SERIES.variables.irisIncrement == true) {
			variables.push({ variableId: 'irisIncrement', name: 'Iris Increment' })
		}
		if (SERIES.variables.irisFine == true) {
			variables.push({ variableId: 'irisFine', name: 'Iris Fine' })
		}
		if (SERIES.variables.zoomAccel == true) {
			variables.push({ variableId: 'zoomAccel', name: 'Soft Zoom Control' })
		}
		if (SERIES.variables.oneshotAutoFocusStatus == true) {
			variables.push({ variableId: 'oneshotAutoFocusStatus', name: 'One Shot AF Status' })
			variables.push({ variableId: 'oneshotAutoFocusResult', name: 'One Shot AF Result' })
		}
		if (SERIES.variables.sharpness == true) {
			variables.push({ variableId: 'sharpness', name: 'Sharpness Level' })
		}
		if (SERIES.variables.noiseReduction == true) {
			variables.push({ variableId: 'noiseReduction', name: 'Noise Reduction Level' })
		}
		if (SERIES.variables.focusDetect == true) {
			variables.push({ variableId: 'focusDetect', name: 'Face Detection AF' })
		}
		if (SERIES.variables.pedestalValue == true) {
			variables.push({ variableId: 'pedestalValue', name: 'Pedestal Value' })
		}

		//White Balance
		if (SERIES.variables.whitebalanceMode == true) {
			variables.push({ variableId: 'whitebalanceMode', name: 'White Balance Mode' })
		}
		if (SERIES.variables.kelvinValue == true) {
			variables.push({ variableId: 'kelvinValue', name: 'Kelvin Value' })
		}
		if (SERIES.variables.rGainValue == true) {
			variables.push({ variableId: 'rGainValue', name: 'Red Gain Value' })
		}
		if (SERIES.variables.bGainValue == true) {
			variables.push({ variableId: 'bGainValue', name: 'Blue Gain Value' })
		}

		//Other
		if (SERIES.variables.colorBars == true) {
			variables.push({ variableId: 'colorBars', name: 'Color Bars ON/OFF' })
		}

		//Recording
		if (SERIES.variables.recording == true) {
			variables.push({ variableId: 'recordStatus', name: 'Recording - Status' })
			variables.push({ variableId: 'recordMode', name: 'Recording - Mode' })
			variables.push({ variableId: 'recordFormat', name: 'Recording - Format (Card A)' })
			variables.push({ variableId: 'media1Status', name: 'Recording - Card A Status' })
			variables.push({ variableId: 'media1RemainingTime', name: 'Recording - Card A Remaining Time (Minutes)' })
			variables.push({ variableId: 'media1VideoInfo', name: 'Recording - Card A Video Format' })
		}
		if (SERIES.variables.recordingCardB == true) {
			variables.push({ variableId: 'media2Status', name: 'Recording - Card B Status' })
			variables.push({ variableId: 'media2RemainingTime', name: 'Recording - Card B Remaining Time (Minutes)' })
		}

		//Operating mode / playback
		if (SERIES.variables.mediaMode == true) {
			variables.push({ variableId: 'operatingMode', name: 'Operating Mode (Camera/Media/Standby)' })
			variables.push({ variableId: 'mediaMode', name: 'Media Mode Screen' })
			variables.push({ variableId: 'playbackStatus', name: 'Playback - Status' })
			variables.push({ variableId: 'playbackTimecode', name: 'Playback - Timecode' })
			variables.push({ variableId: 'playbackTimecodeStart', name: 'Playback - Clip Start Timecode' })
			variables.push({ variableId: 'playbackTimecodeEnd', name: 'Playback - Clip End Timecode' })
			variables.push({ variableId: 'playbackFrame', name: 'Playback - Current Frame' })
			variables.push({ variableId: 'playbackFrameTotal', name: 'Playback - Total Frames' })
		}

		//Crop
		if (SERIES.variables.crop == true) {
			for (const output of self.cropOutputChoices()) {
				variables.push({ variableId: `crop_${output.id}_source`, name: `Crop - ${output.label} Source` })
			}
			for (const area of self.cropAreaChoices()) {
				variables.push({ variableId: `crop${area.id}_x`, name: `Crop - ${area.label} Center X` })
				variables.push({ variableId: `crop${area.id}_y`, name: `Crop - ${area.label} Center Y` })
				variables.push({ variableId: `crop${area.id}_width`, name: `Crop - ${area.label} Width` })
				variables.push({ variableId: `crop${area.id}_height`, name: `Crop - ${area.label} Height` })
				variables.push({ variableId: `crop${area.id}_size`, name: `Crop - ${area.label} Resolution` })
			}
		}

		//Recall Preset
		if (SERIES.variables.presetNames == true) {
			for (let i = 1; i <= 100; i++) {
				variables.push({ variableId: 'presetname_' + i, name: 'Preset ' + i + ' Name' });
			}
		}
		if (SERIES.variables.presetLastUsed == true) {
			variables.push({ variableId: 'presetLastUsed', name: 'Preset Last Used' })
			variables.push({ variableId: 'presetLastUsedNumber', name: 'Preset Last Used Number' })
		}
		if (SERIES.variables.presetRecallMode == true) {
			variables.push({ variableId: 'presetRecallMode', name: 'Preset Recall Mode' })
		}
		if (SERIES.variables.presetTimeValue == true) {
			variables.push({ variableId: 'presetTimeValue', name: 'Preset Time Value' })
		}
		if (SERIES.variables.presetSpeedValue == true) {
			variables.push({ variableId: 'presetSpeedValue', name: 'Preset Speed Value' })
		}

		//Save Preset options. These read back ON/OFF, which parseBoolean also
		//accepts, so they drop straight into the variable mode of Preset - Save.
		if (SERIES.actions.presets == true) {
			for (const option of c.SAVE_PRESET_OPTIONS) {
				variables.push({ variableId: 'savePresetOption_' + option.key, name: 'Save Preset Option - ' + option.label + ' ON/OFF' })
			}
			variables.push({ variableId: 'savePresetOptions', name: 'Save Preset Options - Summary' })
		}

		if (self.config.enableTracking) {
			//build the auto tracking add on variables if enabled
			variables.push({ variableId: 'tracking_autotracking', name: 'Auto Tracking - On/Off' })
			variables.push({ variableId: 'tracking_autozoom', name: 'Auto Tracking - Auto Zoom On/Off' })
			variables.push({ variableId: 'tracking_sensitivity', name: 'Auto Tracking - Sensitivity' })
			variables.push({ variableId: 'tracking_fixtilt', name: 'Auto Tracking - Fix Tilt On/Off' })
			variables.push({ variableId: 'tracking_recoverycontrol', name: 'Auto Tracking - Recovery Control On/Off' })
			variables.push({ variableId: 'tracking_recoverycontrol_time', name: 'Auto Tracking - Recovery Control Time' })
			variables.push({ variableId: 'tracking_restartTracking', name: 'Auto Tracking - Restart Tracking after Manual Operation On/Off' })
			variables.push({ variableId: 'tracking_starttime', name: 'Auto Tracking - Tracking Start Time' })

			variables.push({ variableId: 'tracking_targetautoselect', name: 'Auto Tracking - Tracking Target Auto Select On/Off' })
			variables.push({ variableId: 'tracking_silhouette', name: 'Auto Tracking - Silhouette On/Off' })
			variables.push({ variableId: 'tracking_silhouette_x', name: 'Auto Tracking - Silhouette Position X' })
			variables.push({ variableId: 'tracking_silhouette_y', name: 'Auto Tracking - Silhouette Position Y' })
			variables.push({ variableId: 'tracking_silhouette_size', name: 'Auto Tracking - Silhouette Size' })

			variables.push({ variableId: 'tracking_pantilthaltarea', name: 'Auto Tracking - Pan/Tilt Halting Area On/Off' })

			//visibility upper/left/right/lower
			variables.push({ variableId: 'tracking_visibility_upper_x', name: 'Auto Tracking - Visibility Upper X' })
			variables.push({ variableId: 'tracking_visibility_upper_y', name: 'Auto Tracking - Visibility Upper Y' })
			variables.push({ variableId: 'tracking_visibility_upper_z', name: 'Auto Tracking - Visibility Upper Z' })
			variables.push({ variableId: 'tracking_visibility_left_x', name: 'Auto Tracking - Visibility Left X' })
			variables.push({ variableId: 'tracking_visibility_left_y', name: 'Auto Tracking - Visibility Left Y' })
			variables.push({ variableId: 'tracking_visibility_left_z', name: 'Auto Tracking - Visibility Left Z' })
			variables.push({ variableId: 'tracking_visibility_right_x', name: 'Auto Tracking - Visibility Right X' })
			variables.push({ variableId: 'tracking_visibility_right_y', name: 'Auto Tracking - Visibility Right Y' })
			variables.push({ variableId: 'tracking_visibility_right_z', name: 'Auto Tracking - Visibility Right Z' })
			variables.push({ variableId: 'tracking_visibility_lower_x', name: 'Auto Tracking - Visibility Lower X' })
			variables.push({ variableId: 'tracking_visibility_lower_y', name: 'Auto Tracking - Visibility Lower Y' })
			variables.push({ variableId: 'tracking_visibility_lower_z', name: 'Auto Tracking - Visibility Lower Z' })

			//current camera position
			variables.push({ variableId: 'tracking_current_x', name: 'Auto Tracking - Current X' })
			variables.push({ variableId: 'tracking_current_y', name: 'Auto Tracking - Current Y' })
			variables.push({ variableId: 'tracking_current_z', name: 'Auto Tracking - Current Z' })

			//status of subject detection and target lock
			variables.push({ variableId: 'tracking_status', name: 'Auto Tracking - Tracking Status' })
			variables.push({ variableId: 'tracking_status_raw', name: 'Auto Tracking - Tracking Status (Raw Value)' })
			variables.push({ variableId: 'tracking_target_lock', name: 'Auto Tracking - Target Lock' })
			variables.push({ variableId: 'tracking_multi_target', name: 'Auto Tracking - Multi-Person Tracking Operating' })
			variables.push({ variableId: 'tracking_detection', name: 'Auto Tracking - Camera Detection Enabled/Disabled' })
			variables.push({ variableId: 'tracking_detection_disable_cause', name: 'Auto Tracking - Detection Disable Reason' })
			variables.push({ variableId: 'tracking_targets_detected', name: 'Auto Tracking - Targets Detected' })
			variables.push({ variableId: 'tracking_target_x', name: 'Auto Tracking - Target X' })
			variables.push({ variableId: 'tracking_target_y', name: 'Auto Tracking - Target Y' })
			variables.push({ variableId: 'tracking_target_width', name: 'Auto Tracking - Target Width' })
			variables.push({ variableId: 'tracking_target_height', name: 'Auto Tracking - Target Height' })
		}

		self.setVariableDefinitions(variables);
	},

	checkVariables: function () {
		let self = this;

		try {
			let SERIES = {};

			// Set the model and series selected, if in auto, detect what model is connected
			if (self.config.model === 'Auto') {
				self.data.model = self.data.modelDetected
			} else {
				self.data.model = self.config.model
			}

			self.data.series = self.resolveSeries(self.data.model)

			// Find the specific commands for a given series
			SERIES = self.seriesSpec(self.data.series)

			variableValues = {};

			variableValues.series = self.data.series;
			variableValues.model = self.data.model;

			//System
			variableValues.cameraName = self.data.cameraName;
			variableValues.powerState = self.data.powerState;
			variableValues.tallyProgram = self.data.tallyProgram;
			variableValues.tallyPreview = self.data.tallyPreview;
			variableValues.digitalZoom = self.data.digitalZoom;
			variableValues.digitalMagnificationValue = self.data.digitalMagnificationValue;
			variableValues.imageStabilization = self.data.imageStabilization;
			variableValues.firmwareVersion = self.data.firmwareVersion;
			variableValues.protocolVersion = self.data.protocolVersion;
			variableValues.macAddress = self.data.macAddress;

			//Zoom/Focus
			variableValues.zoomSpeed = self.data.zoomSpeed;
			variableValues.zoomValue = self.data.zoomValue;
			variableValues.focusSpeed = c.CHOICES_FOCUS_SPEED[self.fSpeedIndex].label;
			variableValues.focusValue = self.data.focusValue;
			variableValues.autoFocusMode = self.data.autoFocusMode;

			//Pan/Tilt
			variableValues.panTiltSpeedValue = c.CHOICES_PT_SPEED[self.ptSpeedIndex].label;

			//Exposure
			if (SERIES.variables.exposureShootingMode == true) {
				let index;
				let exposureShootingModeValue = self.data.exposureShootingMode;
				if (SERIES.actions.exposureShootingMode.dropdown) {
					index = SERIES.actions.exposureShootingMode.dropdown.findIndex((EXPSHOOTINGMODE) => EXPSHOOTINGMODE.id == self.data.exposureShootingMode);
					self.exposureShootingModeIndex = index === -1 ? self.exposureShootingModeIndex : index;
					let exposureShootingMode = SERIES.actions.exposureShootingMode.dropdown[self.exposureShootingModeIndex];
					if (exposureShootingMode) {
						exposureShootingModeValue = exposureShootingMode.label;
					}
				}
				else {
					index = c.CHOICES_EXPOSURESHOOTINGMODES_OTHER().findIndex((EXPSHOOTINGMODE) => EXPSHOOTINGMODE.id == self.data.exposureShootingMode);
					self.exposureShootingModeIndex = index === -1 ? self.exposureShootingModeIndex : index;
					let exposureShootingMode = SERIES.actions.exposureShootingMode.dropdown[self.exposureShootingModeIndex];
					if (exposureShootingMode) {
						exposureShootingModeValue = exposureShootingMode.label;
					}
				}
				variableValues.exposureShootingMode = exposureShootingModeValue;
			}

			if (SERIES.variables.exposureMode == true) {
				let index;
				let exposureModeValue = self.data.exposureMode;
				if (SERIES.actions.exposureMode.dropdown) {
					index = SERIES.actions.exposureMode.dropdown.findIndex((EXPMODE) => EXPMODE.id == self.data.exposureMode);
					self.exposureModeIndex = index === -1 ? self.exposureModeIndex : index;
					let exposureMode = SERIES.actions.exposureMode.dropdown[self.exposureModeIndex];
					if (exposureMode) {
						exposureModeValue = exposureMode.label;
					}
				}
				else {
					index = c.CHOICES_EXPOSUREMODES_OTHER().findIndex((EXPMODE) => EXPMODE.id == self.data.exposureMode);
					self.exposureModeIndex = index === -1 ? self.exposureModeIndex : index;
					let exposureMode = SERIES.actions.exposureMode.dropdown[self.exposureModeIndex];
					if (exposureMode) {
						exposureModeValue = exposureMode.label;
					}
				}
				variableValues.exposureMode = exposureModeValue;
			}

			if (SERIES.variables.ae == true) {
				variableValues.aeGainLimitMax = self.data.aeGainLimitMax;
				variableValues.aeGainLimitMaxMin = self.data.aeGainLimitMaxMin;
				variableValues.aeGainLimitMaxMax = self.data.aeGainLimitMaxMax;
				variableValues.aeBrightness = self.data.aeBrightness;
				variableValues.aePhotometry = self.data.aePhotometry;
				variableValues.aeFlickerReduct = self.data.aeFlickerReduct;
				variableValues.aeResp = self.data.aeResp;
			}

			if (SERIES.variables.shutterMode == true) {
				variableValues.shutterMode = self.data.shutterMode;
			}

			if (SERIES.variables.shutterValue == true) {
				let index;
				let shutterValue = self.data.shutterValue;
				if (SERIES.actions.shutter.dropdown) {
					index = SERIES.actions.shutter.dropdown.findIndex((SHUTTER) => SHUTTER.id == self.data.shutterValue);
					self.shutterIndex = index === -1 ? self.shutterIndex : index;
					let shutter = SERIES.actions.shutter.dropdown[self.shutterIndex];
					if (shutter) {
						shutterValue = shutter.label;
					}
				}
				else {
					index = c.CHOICES_SHUTTER_OTHER().findIndex((SHUTTER) => SHUTTER.id == self.data.shutterValue);
					self.shutterIndex = index === -1 ? self.shutterIndex : index;
					let shutter = SERIES.actions.shutter.dropdown[self.shutterIndex];
					if (shutter) {
						shutterValue = shutter.label;
					}
				}
				variableValues.shutterValue = shutterValue;
			}

			if (SERIES.variables.irisMode == true) {
				let value = self.data.irisMode;

				if (self.data.irisMode === 'auto') {
					value = 'Auto';
				}
				else if (self.data.irisMode === 'manual') {
					value = 'Manual';
				}

				variableValues.irisMode = value;
			}

			if (SERIES.variables.irisValue == true) {
				let index;
				let irisValue = self.data.irisValue;
				if (SERIES.actions.iris.dropdown) {
					index = SERIES.actions.iris.dropdown.findIndex((IRIS) => IRIS.id == self.data.irisValue);
					self.irisIndex = index === -1 ? self.irisIndex : index;
					let iris = SERIES.actions.iris.dropdown[self.irisIndex];
					if (iris) {
						irisValue = iris.label;
					}
				}
				else {
					index = c.CHOICES_IRIS_OTHER().findIndex((IRIS) => IRIS.id == self.data.irisValue);
					self.irisIndex = index === -1 ? self.irisIndex : index;
					let iris = SERIES.actions.iris.dropdown[self.irisIndex];
					if (iris) {
						irisValue = iris.label;
					}
				}
				variableValues.irisValue = irisValue;
			}

			if (SERIES.variables.gainMode == true) {
				let value = self.data.gainMode;

				if (self.data.gainMode === 'auto') {
					value = 'Auto';
				}
				else if (self.data.gainMode === 'manual') {
					value = 'Manual';
				}

				variableValues.gainMode = value;
			}

			if (SERIES.variables.gainValue == true) {
				let index;
				let gainValue = self.data.gainValue;
				if (SERIES.actions.gain.dropdown) {
					index = SERIES.actions.gain.dropdown.findIndex((GAIN) => GAIN.id == self.data.gainValue);
					self.gainIndex = index === -1 ? self.gainIndex : index;
					let gain = SERIES.actions.gain.dropdown[self.gainIndex];
					if (gain) {
						gainValue = gain.label;
					}
				}
				else {
					index = c.CHOICES_GAIN_OTHER().findIndex((GAIN) => GAIN.id == self.data.gainValue);
					self.gainIndex = index === -1 ? self.gainIndex : index;
					let gain = SERIES.actions.gain.dropdown[self.gainIndex];
					if (gain) {
						gainValue = gain.label;
					}
				}
				variableValues.gainValue = gainValue;
			}

			if (SERIES.variables.ndfilterValue == true) {
				let index;
				let ndfilterValue = self.data.ndfilterValue;
				if (SERIES.actions.ndfilter.dropdown) {
					index = SERIES.actions.ndfilter.dropdown.findIndex((NDFILTER) => NDFILTER.id == self.data.ndfilterValue);
					self.ndfilterIndex = index === -1 ? self.ndfilterIndex : index;
					let ndfilter = SERIES.actions.ndfilter.dropdown[self.ndfilterIndex];
					if (ndfilter) {
						ndfilterValue = ndfilter.label;
					}
				}
				else {
					index = c.CHOICES_NDFILTER_OTHER().findIndex((NDFILTER) => NDFILTER.id == self.data.ndfilterValue);
					self.ndfilterIndex = index === -1 ? self.ndfilterIndex : index;
					let ndfilter = SERIES.actions.ndfilter.dropdown[self.ndfilterIndex];
					if (ndfilter) {
						ndfilterValue = ndfilter.label;
					}
				}
				variableValues.ndfilterValue = ndfilterValue;
			}

			if (SERIES.variables.ndMode == true) {
				variableValues.ndMode = self.labelFor(SERIES.actions.ndMode, self.data.ndMode);
			}

			if (SERIES.variables.sceneMode == true) {
				variableValues.sceneMode = self.labelFor(SERIES.actions.scene, self.data.sceneMode);
			}

			if (SERIES.variables.gainIncrement == true) {
				variableValues.gainIncrement = self.labelFor(SERIES.actions.gainIncrement, self.data.gainIncrement);
			}

			if (SERIES.variables.irisIncrement == true) {
				variableValues.irisIncrement = self.labelFor(SERIES.actions.irisIncrement, self.data.irisIncrement);
			}

			if (SERIES.variables.irisFine == true) {
				variableValues.irisFine = self.data.irisFine;
			}

			if (SERIES.variables.zoomAccel == true) {
				variableValues.zoomAccel = self.labelFor(SERIES.actions.zoomAccel, self.data.zoomAccel);
			}

			if (SERIES.variables.oneshotAutoFocusStatus == true) {
				variableValues.oneshotAutoFocusStatus = self.data.oneshotAutoFocusStatus;
				variableValues.oneshotAutoFocusResult = self.data.oneshotAutoFocusResult;
			}

			if (SERIES.variables.sharpness == true) {
				variableValues.sharpness = self.data.sharpness;
			}

			if (SERIES.variables.noiseReduction == true) {
				variableValues.noiseReduction = self.data.noiseReduction;
			}

			if (SERIES.variables.focusDetect == true) {
				variableValues.focusDetect = self.labelFor(SERIES.actions.focusDetect, self.data.focusDetect);
			}

			if (SERIES.variables.pedestalValue == true) {
				let index;
				let pedestalValue = self.data.pedestalValue;
				if (SERIES.actions.pedestal.dropdown) {
					index = SERIES.actions.pedestal.dropdown.findIndex((PEDESTAL) => PEDESTAL.id == self.data.pedestalValue);
					self.pedestalIndex = index === -1 ? self.pedestalIndex : index;
					let pedestal = SERIES.actions.pedestal.dropdown[self.pedestalIndex];
					if (pedestal) {
						pedestalValue = pedestal.label;
					}
				}
				else {
					index = c.CHOICES_PEDESTAL_OTHER().findIndex((PEDESTAL) => PEDESTAL.id == self.data.pedestalValue);
					self.pedestalIndex = index === -1 ? self.pedestalIndex : index;
					let pedestal = SERIES.actions.pedestal.dropdown[self.pedestalIndex];
					if (pedestal) {
						pedestalValue = pedestal.label;
					}
				}
				variableValues.pedestalValue = pedestalValue;
			}

			//White Balance
			if (SERIES.variables.whitebalanceMode == true) {
				let wbmode = SERIES.actions.whitebalanceMode.dropdown.find((WBMODE) => WBMODE.id == self.data.whitebalanceMode);
				if (wbmode) {
					let value = wbmode.label;
					variableValues.whitebalanceMode = value;
				}
			}

			if (SERIES.variables.kelvinValue == true) {
				let kelvin = SERIES.actions.kelvin.dropdown.find((KELVIN) => KELVIN.id == self.data.kelvinValue);
				if (kelvin) {
					let value = kelvin.label;
					variableValues.kelvinValue = value;
				}
			}

			if (SERIES.variables.rGainValue == true) {
				let rGain = SERIES.actions.rGain.dropdown.find((RGAIN) => RGAIN.id == self.data.rGainValue);
				if (rGain) {
					let value = rGain.label;
					variableValues.rGainValue = value;
				}
			}

			if (SERIES.variables.bGainValue == true) {
				let bGain = SERIES.actions.bGain.dropdown.find((BGAIN) => BGAIN.id == self.data.bGainValue);
				if (bGain) {
					let value = bGain.label;
					variableValues.bGainValue = value;
				}
			}

			variableValues.colorBars = self.data.colorBars;

			//Recording
			if (SERIES.variables.recording == true) {
				variableValues.recordStatus = self.labelFor({ dropdown: c.CHOICES_RECORD_STATUS }, self.data.recordStatus);
				variableValues.recordMode = self.data.recordMode;
				variableValues.recordFormat = self.data.recordFormat;
				variableValues.media1Status = self.labelFor({ dropdown: c.CHOICES_MEDIA_STATUS }, self.data.media1Status);
				//only meaningful while the card is recordable (spec B.4)
				variableValues.media1RemainingTime = self.data.media1Status === 'recordable' ? self.data.media1RemainingTime : '';
				variableValues.media1VideoInfo = self.data.media1VideoInfo;
			}
			if (SERIES.variables.recordingCardB == true) {
				variableValues.media2Status = self.labelFor({ dropdown: c.CHOICES_MEDIA_STATUS }, self.data.media2Status);
				variableValues.media2RemainingTime = self.data.media2Status === 'recordable' ? self.data.media2RemainingTime : '';
			}

			//Operating mode / playback
			if (SERIES.variables.mediaMode == true) {
				variableValues.operatingMode = self.labelFor({ dropdown: c.CHOICES_OPERATING_MODE }, self.data.operatingMode);
				variableValues.mediaMode = self.labelFor({ dropdown: c.CHOICES_MEDIA_MODE }, self.data.mediaMode);
				variableValues.playbackStatus = self.labelFor({ dropdown: c.CHOICES_PLAYBACK_STATUS }, self.data.playbackStatus);
				variableValues.playbackTimecode = self.data.playbackTimecode;
				variableValues.playbackTimecodeStart = self.data.playbackTimecodeStart;
				variableValues.playbackTimecodeEnd = self.data.playbackTimecodeEnd;
				variableValues.playbackFrame = self.data.playbackFrame;
				variableValues.playbackFrameTotal = self.data.playbackFrameTotal;
			}

			//Crop
			if (SERIES.variables.crop == true) {
				for (const [output, state] of Object.entries(self.data.cropOutputs)) {
					variableValues[`crop_${output}_source`] = c.cropSourceLabel(state.source);
				}
				for (const [area, frame] of Object.entries(self.data.cropAreas)) {
					variableValues[`crop${area}_x`] = frame.x;
					variableValues[`crop${area}_y`] = frame.y;
					variableValues[`crop${area}_width`] = frame.width;
					variableValues[`crop${area}_height`] = frame.height;
					variableValues[`crop${area}_size`] = frame.size;
				}
			}

			//Recall Preset
			if (SERIES.variables.presetNames == true) {
				for (let i = 1; i <= 100; i++) {
					variableValues[`presetname_${i}`] = self.data[`presetname${i}`];
				}
			}

			if (SERIES.variables.presetLastUsed == true) {
				let indexLastUsed = c.CHOICES_PRESETS().findIndex((PRESETLASTUSED) => PRESETLASTUSED.id == self.data.presetLastUsed);
				if (indexLastUsed == -1) {
					indexLastUsed = 0;
				}
				self.presetLastUsedIndex = indexLastUsed;
				variableValues.presetLastUsed = c.CHOICES_PRESETS()[indexLastUsed].label;
				variableValues.presetLastUsedNumber = self.data.presetLastUsed;
			}

			if (SERIES.variables.presetRecallMode == true) {
				let index = c.CHOICES_PRESETRECALLMODES.findIndex((PRESETRECALLMODE) => PRESETRECALLMODE.id == self.data.presetRecallMode);
				if (index == -1) {
					index = 0;
				}
				self.presetRecallModeIndex = index === -1 ? self.presetRecallModeIndex : index;
				variableValues.presetRecallMode = c.CHOICES_PRESETRECALLMODES[index].label;
			}

			if (SERIES.variables.presetTimeValue == true) {
				let value = c.CHOICES_PSTIME().find((PRESETTIMEVALUE) => PRESETTIMEVALUE.id == self.data.presetTimeValue).varLabel;
				variableValues.presetTimeValue = value;
			}

			if (SERIES.variables.presetSpeedValue == true) {
				let value = c.CHOICES_PSSPEED().find((PRESETSPEEDVALUE) => PRESETSPEEDVALUE.id == self.data.presetSpeedValue).varLabel;
				variableValues.presetSpeedValue = value;
			}

			if (SERIES.actions.presets == true) {
				let enabled = [];

				for (const option of c.SAVE_PRESET_OPTIONS) {
					let on = self.data.savePresetOptions[option.key] == true;
					variableValues['savePresetOption_' + option.key] = on ? 'ON' : 'OFF';

					if (on) {
						enabled.push(option.short);
					}
				}

				variableValues.savePresetOptions = enabled.length ? enabled.join(', ') : 'None';
			}

			if (self.config.enableTracking) {
				//build the auto tracking add on variables if enabled
				if (self.data.trackingConfig) {
					variableValues.tracking_autotracking = [0,1,'0','1'].includes(self.data.trackingConfig.trackingEnable) ? (self.data.trackingConfig.trackingEnable == '1' ? 'On' : 'Off') : 'Unknown';
					variableValues.tracking_autozoom = self.data.trackingConfig.autoZoomEnable == '1' ? 'On' : 'Off';
					variableValues.tracking_sensitivity = self.data.trackingConfig.sensitivity;
					variableValues.tracking_fixtilt = self.data.trackingConfig.tiltFixed == '1' ? 'On' : 'Off';
					variableValues.tracking_recoverycontrol = self.data.trackingConfig.recoveryControl == '1' ? 'On' : 'Off';
					variableValues.tracking_recoverycontrol_time = self.data.trackingConfig.recoveryControlTime;
					variableValues.tracking_restartTracking = self.data.trackingConfig.trackingRestartEnable == '1' ? 'On' : 'Off';
					variableValues.tracking_starttime = self.data.trackingConfig.trackingStartTime;

					variableValues.tracking_targetautoselect = self.data.trackingConfig.targetSelection == '1' ? 'On' : 'Off';
					variableValues.tracking_silhouette = self.data.trackingConfig.zoomControlEnable == '1' ? 'On' : 'Off';

					if (self.data.trackingConfig.targetPosition) {
						let silhouettePosition = self.data.trackingConfig.targetPosition.split(':');
						variableValues.tracking_silhouette_x = silhouettePosition[0];
						variableValues.tracking_silhouette_y = silhouettePosition[1];
					}
					variableValues.tracking_silhouette_size = self.data.trackingConfig.targetSizeLevel;

					variableValues.tracking_pantilthaltarea = self.data.trackingConfig.trackingDisableAreaEnable == '1' ? 'On' : 'Off';

					//visibility upper/left/right/lower
					if (self.data.trackingConfig.visibilityLimitUpper) {
						let visibilityLimitUpper = self.data.trackingConfig.visibilityLimitUpper.split(':');
						variableValues.tracking_visibility_upper_x = visibilityLimitUpper[0];
						variableValues.tracking_visibility_upper_y = visibilityLimitUpper[1];
						variableValues.tracking_visibility_upper_z = visibilityLimitUpper[2];
					}

					if (self.data.trackingConfig.visibilityLimitLeft) {
						let visibilityLimitLeft = self.data.trackingConfig.visibilityLimitLeft.split(':');
						variableValues.tracking_visibility_left_x = visibilityLimitLeft[0];
						variableValues.tracking_visibility_left_y = visibilityLimitLeft[1];
						variableValues.tracking_visibility_left_z = visibilityLimitLeft[2];
					}

					if (self.data.trackingConfig.visibilityLimitRight) {
						let visibilityLimitRight = self.data.trackingConfig.visibilityLimitRight.split(':');
						variableValues.tracking_visibility_right_x = visibilityLimitRight[0];
						variableValues.tracking_visibility_right_y = visibilityLimitRight[1];
						variableValues.tracking_visibility_right_z = visibilityLimitRight[2];
					}

					if (self.data.trackingConfig.visibilityLimitLower) {
						let visibilityLimitLower = self.data.trackingConfig.visibilityLimitLower.split(':');
						variableValues.tracking_visibility_lower_x = visibilityLimitLower[0];
						variableValues.tracking_visibility_lower_y = visibilityLimitLower[1];
						variableValues.tracking_visibility_lower_z = visibilityLimitLower[2];
					}
				}

				if (self.data.trackingInformation) {
					//current camera position
					if (self.data.trackingInformation.camera_ptz_info) {
						let currentPosition = self.data.trackingInformation.camera_ptz_info;
						if (currentPosition.pan_pos !== undefined) {
							variableValues.tracking_current_x = String(currentPosition.pan_pos).slice(0, -1);
						}
						if (currentPosition.tilt_pos !== undefined) {
							variableValues.tracking_current_y = String(currentPosition.tilt_pos).slice(0, -1);
						}
						if (currentPosition.zoom_pos !== undefined) {
							variableValues.tracking_current_z = String(currentPosition.zoom_pos).slice(0, -1);
						}
					}

					variableValues.tracking_status = 'Unknown';
					variableValues.tracking_status_raw = '';
					variableValues.tracking_target_lock = 'Unknown';
					/* Target Detection and Lock */
					if (self.data.trackingInformation.tracking_info) {
						let trackingInfo = self.data.trackingInformation.tracking_info;
						//track_status is the documented field (3 = Tracking); track_result only
						//appears in the spec's response example, so it is just a fallback
						if (trackingInfo.track_status !== undefined) {
							variableValues.tracking_status = self.labelFor({ dropdown: c.CHOICES_TRACKING_STATUS }, trackingInfo.track_status);
							variableValues.tracking_status_raw = trackingInfo.track_status;
							variableValues.tracking_target_lock = trackingInfo.track_status == '3' ? 'On' : 'Off'
						}
						else if (trackingInfo.track_result !== undefined) {
							variableValues.tracking_target_lock = trackingInfo.track_result == '0' ? 'On' : 'Off'
						}
						if (trackingInfo.control_info && trackingInfo.control_info.composition_assist && trackingInfo.control_info.composition_assist.assisting_multi_target !== undefined) {
							variableValues.tracking_multi_target = trackingInfo.control_info.composition_assist.assisting_multi_target == '1' ? 'On' : 'Off';
						}
						if (trackingInfo.target_info !== undefined) {
							if (trackingInfo.target_info.pos) {
								variableValues.tracking_target_x = trackingInfo.target_info.pos.x;
								variableValues.tracking_target_y = trackingInfo.target_info.pos.y;
								variableValues.tracking_target_width = trackingInfo.target_info.pos.w;
								variableValues.tracking_target_height = trackingInfo.target_info.pos.h;
							}

						}
					}
					/* Number of targets detected */
					if (self.data.trackingInformation.detection_info) {
						let detectionInfo = self.data.trackingInformation.detection_info;
						variableValues.tracking_targets_detected = detectionInfo.detection_num;
						if (detectionInfo.detection_enable !== undefined) {
							variableValues.tracking_detection = detectionInfo.detection_enable == '1' ? 'Enabled' : 'Disabled';
						}
						if (detectionInfo.detection_disable_cause !== undefined) {
							variableValues.tracking_detection_disable_cause = self.labelFor({ dropdown: c.CHOICES_TRACKING_DETECTION_DISABLE_CAUSE }, detectionInfo.detection_disable_cause);
						}
					}
				}



			}

			self.setVariableValues(variableValues);
		}
		catch (error) {
			self.log('error', 'Error parsing Variables from PTZ: ' + String(error))
			console.log(error);
		}
	}
}
