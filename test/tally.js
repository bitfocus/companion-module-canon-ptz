// Regression tests for tally readback. Exercise the camera's info.cgi
// response through processResult, then inspect the actual variables and
// feedback callbacks used by Companion.
const assert = require('node:assert/strict')
const state = require('../src/state')
const actions = require('../src/actions')
const feedbacks = require('../src/feedbacks')
const variables = require('../src/variables')
const presets = require('../src/presets')
const polling = require('../src/polling')
const tracking = require('../src/tracking')
const utils = require('../src/utils')

let checks = 0

function makeInstance(model) {
	const self = {
		config: { model, host: '', httpPort: 80, interval: 5000 },
		data: state.defaultData(),
		ptzCommand: 'control.cgi?',
		definitions: {},
		logs: [],
		setActionDefinitions(d) { this.definitions.actions = d },
		setFeedbackDefinitions(d) { this.definitions.feedbacks = d },
		setVariableDefinitions(d) { this.definitions.variables = d },
		setPresetDefinitions(d) { this.definitions.presets = d },
		setVariableValues(v) { this.definitions.variableValues = v },
		updateStatus() {},
		log(level, message) { this.logs.push([level, message]) },
	}
	Object.assign(self, actions, feedbacks, variables, presets, polling, tracking, utils)
	Object.assign(self, {
		checkFeedbacks() {},
		sendPTZ() {},
		sendTrackingCommand() {},
		getCameraInformation() {},
		getCameraInformation_Delayed() {},
	})
	Object.assign(self, state.defaultIndexes())
	self.initActions()
	self.initFeedbacks()
	self.initVariables()
	self.initPresets()
	return self
}

function poll(self, lines) {
	self.processResult({ response: { data: lines.join('\n') } })
}

function check(self, label, program, preview) {
	const v = self.definitions.variableValues
	const f = self.definitions.feedbacks
	for (const [name, expected] of [['tallyProgram', program], ['tallyPreview', preview]]) {
		assert.equal(self.data[name], expected, label + ' internal ' + name)
		assert.equal(v[name], expected, label + ' variable ' + name)
		assert.equal(f[name].callback({ options: { option: '1' } }), expected === 'on', label + ' ON feedback ' + name)
		assert.equal(f[name].callback({ options: { option: '0' } }), expected === 'off', label + ' OFF feedback ' + name)
		checks += 4
	}
	assert.deepEqual(self.logs.filter(([level]) => level === 'error'), [], label + ' no errors')
	checks++
}

for (const model of ['Canon CR-N300', 'Canon CR-N500']) {
	const self = makeInstance(model)
	// Program -> Preview -> Program must clear the previous tally; simple
	// state-only/mode-only updates and reverse field order must work too.
	poll(self, ['f.tally:=on', 'f.tally.mode:=program'])
	check(self, model + ' program', 'on', 'off')
	poll(self, ['f.tally.mode:=preview', 'f.tally==on'])
	check(self, model + ' reverse order preview clears program', 'off', 'on')
	poll(self, ['f.tally.mode:=program'])
	check(self, model + ' mode-only program clears preview', 'on', 'off')
	poll(self, ['f.tally.mode:=preview_program'])
	check(self, model + ' explicit combined mode', 'on', 'on')
	poll(self, ['f.tally:=off'])
	check(self, model + ' off clears both', 'off', 'off')
	poll(self, ['f.tally:=on', 'f.tally.mode:=preview'])
	check(self, model + ' back to preview', 'off', 'on')
	poll(self, ['f.tally.mode:=future_mode'])
	check(self, model + ' unknown mode clears stale feedback', '', '')
	poll(self, ['f.tally.mode:=program'])
	check(self, model + ' recover after unknown mode', 'on', 'off')
	poll(self, ['f.tally:=unknown'])
	check(self, model + ' unknown state', '', '')
	poll(self, ['f.tally:=on'])
	check(self, model + ' recover state without mode', 'on', 'off')
	poll(self, ['c.1.name.utf8:=Camera 1'])
	check(self, model + ' unrelated poll leaves tally intact', 'on', 'off')
	poll(self, ['f.tally==on', 'f.tally.mode==program'])
	check(self, model + ' unchanged poll remains correct', 'on', 'off')
	poll(self, ['f.tally.mode:=preview', 'f.tally:=off'])
	check(self, model + ' off when immediately switching modes', 'off', 'off')

	const unknown = makeInstance(model)
	poll(unknown, ['f.tally:=on'])
	check(unknown, model + ' on without known mode', '', '')
	poll(unknown, ['f.tally.mode:=preview'])
	check(unknown, model + ' partial mode arrives later', 'off', 'on')
}
console.log(checks + ' tally readback regression checks passed')
