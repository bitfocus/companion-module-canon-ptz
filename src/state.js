//Initial instance state, kept here so the smoke test builds the same
//instance the module does. Anything added to a model profile that needs
//backing state belongs in one of these two.

module.exports = {
	//Values read back from the camera, plus the cached lists the action
	//dropdowns are rebuilt from. A list must start as null: initActions()
	//treats "not null" as "the camera has told us, rebuild from it".
	defaultData: function () {
		return {
			debug: false,
			model: 'Auto',
			modelDetected: '',
			series: 'Auto',
			//System
			cameraName: '',
			powerState: '',
			tallyState: '',
			tallyMode: '',
			tallyProgram: '',
			tallyPreview: '',
			digitalZoom: '',
			digitalMagnificationValue: '',
			digitalMagnificationListString: '',
			digitalMagnificationList: null,
			imageStabilization: '',
			firmwareVersion: '',
			protocolVersion: '',
			macAddress: '',
			platformStatus: '',
	
			//Zoom/Focus
			zoomSpeed: 8,
			zoomValue: '', //unknown starting value (for XF605 etc)
			focusSpeed: 1,
			focusValue: 0,
			autoFocusMode: '',
	
			//Pan/Tilt
			panTiltSpeedValue: 625,
	
			//Exposure
			exposureShootingMode: 'auto',
			exposureShootingModeListString: '',
			exposureShootingModeList: null,
			exposureMode: 'auto',
			exposureModeListString: '',
			exposureModeList: null,
			aeGainLimitMax: 330,
			aeGainLimitMaxMin: -60,
			aeGainLimitMaxMax: 330,
			aeBrightness: 0,
			aeBrightnessListString: '',
			aeBrightnessList: null,
			aePhotometry: 'center',
			aePhotometryListString: '',
			aePhotometryList: null,
			aeFlickerReduct: 'off',
			aeFlickerReductListString: '',
			aeFlickerReductList: null,
			aeResp: 1,
			aeRespMin: 0,
			aeRespMax: 2,
			shutterMode: 'manual',
			shutterValue: 2,
			shutterListString: '',
			shutterList: null,
			irisMode: 'manual',
			irisValue: 180,
			irisListString: '',
			irisList: null,
			gainMode: 'manual',
			gainValue: 10,
			ndfilterValue: '0',
			pedestalValue: '',
	
			//White Balance
			whitebalanceMode: 'auto',
			whitebalanceModeListString: '',
			whitebalanceModeList: null,
			kelvinValue: '2000',
			kelvinListString: '',
			kelvinList: null,
			rGainValue: '0',
			bGainValue: '0',
		
			//Other
			colorBars: '',

			//Recording (f.rec.*). Card B only exists on the camcorder bodies.
			recordStatus: '', //idle | rec
			recordMode: '',
			recordFormat: '',
			media1Status: '', //recordable | unrecordable
			media1RemainingTime: '', //minutes, only meaningful while recordable
			media1VideoInfo: '',
			media2Status: '',
			media2RemainingTime: '',

			//Operating mode and playback (CR-N700/CR-N400 media mode)
			operatingMode: '', //f.mode.status: camera, media, standby, switching_*
			mediaMode: '', //f.mediamode: idle, index, playback, transfer, delete, refine
			playbackStatus: '',
			playbackTimecode: '',
			playbackTimecodeStart: '',
			playbackTimecodeEnd: '',
			playbackFrame: '',
			playbackFrameTotal: '',

			//Crop. Keyed by the camera's own names so nothing has to be
			//hard-coded per model: outputs by "output1".., areas by 1..k.count
			cropCount: 0,
			cropOutputNames: {}, //output1 -> '12g-sdi', from f.output.list
			cropOutputs: {}, //output1 -> { source, list: [] }
			cropAreas: {}, //1 -> { size, x, xMin, xMax, y, yMin, yMax, width, widthMin, widthMax, height }
			cropShapeString: '', //what the crop dropdowns were last built from

			//Recall Preset
			presetCount: 100,
			presetLastUsed: 1,
			presetRecallMode: 'normal',
			presetTimeValue: 2000,
			presetSpeedValue: 1,

			//Save Preset options. Module-owned toggles, so a Save Preset button can
			//follow a set of switches without the user building custom variables
			//first. Restored from config in loadSavePresetOptions() -- defaultData()
			//runs again on every configUpdated(), which would otherwise reset these
			//every time somebody opened the config page.
			savePresetOptions: {
				ptz: true,
				focus: true,
				exposure: true,
				whitebalance: true,
				is: true,
				cp: true,
			},
	
			trackingConfig: {},
			trackingInformation: {},
		}
	},

	//Cursor positions for the up/down actions, and their matching values
	defaultIndexes: function () {
		return {
			//cleared here so swapping cameras re-reports an unknown model once
			unknownModelLogged: false,
			//Motion Between Two Presets, so a stop action can end a running loop
			motionPsetRunning: false,
			motionPsetTimer: undefined,
			ptSpeed: 625,
			ptSpeedIndex: 4,
			zSpeed: 8,
			zSpeedIndex: 7,
			fSpeed: 1,
			fSpeedIndex: 1,
			exposureModeIndex: 0,
			shutterValue: 0,
			shutterIndex: 0,
			irisValue: 'auto',
			irisIndex: 0,
			gainValue: 'auto',
			gainIndex: 0,
			ndfilterValue: '0',
			ndfilterIndex: 0,
			sharpness: '',
			noiseReduction: '',
			focusDetect: '',
			pedestalValue: 0,
			pedestalIndex: 51,
			whitebalanceModeIndex: 0,
			kelvinIndex: 0,
			kelvinValue: 2820,
			rGainIndex: 50,
			rGainValue: 0,
			bGainIndex: 50,
			bGainValue: 0,
			presetRecallModeIndex: 0,
			presetLastUsedIndex: 0,
			presetDriveTimeIndex: 0,
			presetDriveSpeedIndex: 0,
		}
	}
}
