// Exercise the actual action, camera response parser, variable and boolean feedback.
const assert = require('node:assert/strict')
const state = require('../src/state')
const actions = require('../src/actions')
const feedbacks = require('../src/feedbacks')
const variables = require('../src/variables')
const presets = require('../src/presets')
const polling = require('../src/polling')
const tracking = require('../src/tracking')
const utils = require('../src/utils')
function instance(model) {
	const self = {
		config: { model, host: '', httpPort: 80, interval: 5000 },
		data: state.defaultData(), ptzCommand: 'control.cgi?', definitions: {}, sent: [], refreshes: 0,
		setActionDefinitions(d) { this.definitions.actions = d },
		setFeedbackDefinitions(d) { this.definitions.feedbacks = d },
		setVariableDefinitions(d) { this.definitions.variables = d },
		setPresetDefinitions(d) { this.definitions.presets = d },
		setVariableValues(v) { this.definitions.variableValues = v },
		updateStatus() {}, log() {},
	}
	Object.assign(self, actions, feedbacks, variables, presets, polling, tracking, utils,
		{ checkFeedbacks() {}, sendPTZ(base, cmd) { this.sent.push(base + cmd) }, getCameraInformation() {},
			getCameraInformation_Delayed() { this.refreshes++ }, sendTrackingCommand() {} }, state.defaultIndexes())
	self.initActions(); self.initFeedbacks(); self.initVariables(); self.initPresets()
	return self
}
async function run() {
	for (const model of ['Canon CR-N300', 'Canon CR-N500', 'Canon CR-N100']) {
		const self = instance(model)
		const powered = model !== 'Canon CR-N100'
		const action = self.definitions.actions.imageStabilization
		const fb = self.definitions.feedbacks.imageStabilization
		assert.deepEqual(action.options[0].choices.map(x=>x.id), powered ? [0,1,2] : [0,1])
		assert.deepEqual(fb.options[0].choices.map(x=>x.id), powered ? ['0','1','2'] : ['0','1'])
		for (const [id,mode] of [[0,'off'],[1,'on1'],[2,'on2']]) {
			self.sent = []
			const prior = self.data.imageStabilization
			const refreshes = self.refreshes
			await action.callback({ options: { bol: id } })
			if (id===2 && !powered) { assert.deepEqual(self.sent,[]); assert.equal(self.refreshes,refreshes); continue }
			assert.deepEqual(self.sent,['control.cgi?c.1.is='+mode])
			assert.equal(self.data.imageStabilization,prior)
			assert.equal(self.refreshes,refreshes+1)
			self.processResult({ response: { data: 'c.1.is:='+mode } })
			assert.equal(self.data.imageStabilization,mode)
			assert.equal(self.definitions.variableValues.imageStabilization,mode)
			for(const n of [0,1,2])assert.equal(fb.callback({options:{option:String(n)}}), n===id)
		}
		const before=self.sent.length
		await action.callback({options:{bol:99}})
		assert.equal(self.sent.length,before)
		self.data.imageStabilization=''
		assert.equal(fb.callback({options:{option:'0'}}),false)
		assert.equal(fb.callback({options:{option:'1'}}),false)
		assert.equal(fb.callback({options:{option:'2'}}),false)
	}
	console.log('Image stabilization tests passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
