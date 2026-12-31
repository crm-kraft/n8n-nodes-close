// Automatic tests for @crm-kraft/n8n-nodes-close.
// Run: npm test  (builds first, then node --test "test/*.test.cjs")
// No network and no Close account are used: the Close API call is replaced by a recorder.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const generic = require(path.join(root, 'dist/nodes/Close/GenericFunctions.js'));
const { Close } = require(path.join(root, 'dist/nodes/Close/Close.node.js'));
const { CloseTrigger } = require(path.join(root, 'dist/nodes/CloseTrigger/CloseTrigger.node.js'));
const pkg = require(path.join(root, 'package.json'));

function findParam(props, name, resource, operation) {
	return props.find((p) => {
		if (p.name !== name) return false;
		const show = (p.displayOptions && p.displayOptions.show) || {};
		if (resource && !(show.resource || []).includes(resource)) return false;
		if (operation && !(show.operation || []).includes(operation)) return false;
		return true;
	});
}

function optionNames(collectionParam) {
	return (collectionParam.options || []).map((o) => o.name);
}

// Minimal fake of n8n's IExecuteFunctions.
function fakeContext(params, calls) {
	return {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name, _i, fallback) => (name in params ? params[name] : fallback),
		getNode: () => ({ name: 'Close', type: 'close' }),
		continueOnFail: () => false,
		helpers: {
			returnJsonArray: (data) => (Array.isArray(data) ? data.map((d) => ({ json: d })) : [{ json: data }]),
			constructExecutionMetaData: (data) => data,
		},
	};
}

async function runWithRecorder(params) {
	const calls = [];
	const original = generic.closeApiRequest;
	generic.closeApiRequest = async function (method, endpoint, body, qs) {
		calls.push({ method, endpoint, body: JSON.parse(JSON.stringify(body || {})), qs });
		return { id: 'lead_test', ok: true };
	};
	try {
		const node = new Close();
		await node.execute.call(fakeContext(params, calls));
	} finally {
		generic.closeApiRequest = original;
	}
	return calls;
}

test('package metadata: name, version and node entry points exist', () => {
	assert.equal(pkg.name, '@crm-kraft/n8n-nodes-close');
	assert.match(pkg.version, /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/);
	for (const rel of pkg.n8n.nodes) assert.ok(fs.existsSync(path.join(root, rel)), rel + ' missing');
	for (const rel of pkg.n8n.credentials) assert.ok(fs.existsSync(path.join(root, rel)), rel + ' missing');
});

test('nodes load and expose their descriptions', () => {
	const close = new Close();
	const trigger = new CloseTrigger();
	assert.equal(close.description.name, 'close');
	assert.ok(Array.isArray(close.description.properties) && close.description.properties.length > 50);
	assert.equal(trigger.description.name, 'closeTrigger');
});

test('lead resource offers the core operations', () => {
	const props = new Close().description.properties;
	const op = findParam(props, 'operation', 'lead');
	const values = op.options.map((o) => o.value);
	for (const v of ['create', 'update', 'get', 'getAll', 'delete', 'merge', 'search']) {
		assert.ok(values.includes(v), 'lead operation missing: ' + v);
	}
});

// Slack list "N8N Bugs & Suggestion", record "Fix Update Lead Module":
// Update Lead must NOT offer contact email / contact name / contact phone,
// and MUST offer Address (label, line 1, line 2, city, state, ZIP, country) and the lead Display Name.
test('Update Lead: contact email, name and phone are not offered', () => {
	const props = new Close().description.properties;
	const upd = findParam(props, 'additionalFields', 'lead', 'update');
	assert.ok(upd, 'Update Lead additional fields missing');
	const names = optionNames(upd);
	for (const n of ['contact_email', 'contact_name', 'contact_phone']) {
		assert.ok(!names.includes(n), 'Update Lead still offers ' + n);
	}
});

test('Update Lead: Address and Display Name are offered', () => {
	const props = new Close().description.properties;
	const upd = findParam(props, 'additionalFields', 'lead', 'update');
	const names = optionNames(upd);
	assert.ok(names.includes('addresses'), 'Address missing on Update Lead');
	assert.ok(names.includes('display_name'), 'Display Name missing on Update Lead');
	const addr = upd.options.find((o) => o.name === 'addresses');
	const values = addr.options[0].values.map((v) => v.name);
	for (const f of ['label', 'address_1', 'address_2', 'city', 'state', 'zipcode', 'country']) {
		assert.ok(values.includes(f), 'address field missing: ' + f);
	}
});

test('Create Lead: contact email, name and phone stay available', () => {
	const props = new Close().description.properties;
	const cre = findParam(props, 'additionalFields', 'lead', 'create');
	assert.ok(cre, 'Create Lead additional fields missing');
	const names = optionNames(cre);
	for (const n of ['contact_email', 'contact_name', 'contact_phone']) {
		assert.ok(names.includes(n), 'Create Lead lost ' + n);
	}
});

test('Update Lead request: sends name and addresses, never contact fields', async () => {
	const calls = await runWithRecorder({
		resource: 'lead',
		operation: 'update',
		leadId: 'lead_123',
		additionalFields: {
			display_name: 'Acme GmbH',
			contact_email: 'old@example.com',
			contact_name: 'Old Contact',
			contact_phone: '+49000',
			addresses: {
				addressValues: [
					{ label: 'business', address_1: 'Main 1', address_2: '', city: 'Berlin', state: '', zipcode: '10115', country: 'DE' },
				],
			},
		},
		customFields: { mappingMode: 'defineBelow', value: null },
	});
	assert.equal(calls.length, 1);
	assert.equal(calls[0].method, 'PUT');
	assert.equal(calls[0].endpoint, '/lead/lead_123/');
	const body = calls[0].body;
	assert.equal(body.name, 'Acme GmbH');
	assert.deepEqual(body.addresses, [
		{ label: 'business', address_1: 'Main 1', city: 'Berlin', zipcode: '10115', country: 'DE' },
	]);
	for (const k of ['contacts', 'contact_email', 'contact_name', 'contact_phone']) {
		assert.ok(!(k in body), 'Update Lead sent ' + k);
	}
});

test('Create Lead request: keeps inline contact creation', async () => {
	const calls = await runWithRecorder({
		resource: 'lead',
		operation: 'create',
		companyName: 'Acme GmbH',
		additionalFields: { contact_name: 'Jane Doe', contact_email: 'jane@example.com', contact_phone: '+49111' },
		customFields: { mappingMode: 'defineBelow', value: null },
	});
	assert.equal(calls.length, 1);
	assert.equal(calls[0].method, 'POST');
	assert.equal(calls[0].endpoint, '/lead/');
	assert.equal(calls[0].body.name, 'Acme GmbH');
	assert.deepEqual(calls[0].body.contacts, [
		{ name: 'Jane Doe', emails: [{ email: 'jane@example.com', type: 'office' }], phones: [{ phone: '+49111', type: 'office' }] },
	]);
});

// n8n community-package scan: supported categories, no trigger as AI tool, no hidden webhook errors.
test('nodes use only the supported Sales category; only the action node is an AI tool', () => {
	const close = new Close().description;
	const trigger = new CloseTrigger().description;
	assert.deepEqual(close.codex.categories, ['Sales']);
	assert.deepEqual(trigger.codex.categories, ['Sales']);
	assert.equal(close.usableAsTool, true);
	assert.ok(!trigger.usableAsTool);
});

test('Close Trigger: a failed webhook delete is logged, returns false and keeps the webhook ID', async () => {
	const staticData = { webhookId: 'whsub_1' };
	const logged = [];
	const original = generic.closeApiRequest;
	generic.closeApiRequest = async () => {
		throw new Error('Close is down');
	};
	try {
		const result = await new CloseTrigger().webhookMethods.default.delete.call({
			getWorkflowStaticData: () => staticData,
			logger: { error: (message) => logged.push(message) },
		});
		assert.equal(result, false);
	} finally {
		generic.closeApiRequest = original;
	}
	assert.equal(staticData.webhookId, 'whsub_1');
	assert.equal(logged.length, 1);
	assert.match(logged[0], /whsub_1.*Close is down/);
});

// Record "On on custom activity instance published": n8n puts "On" in front of every event name.
test('Close Trigger: no event name starts with "On", and the published event keeps its value', () => {
	const event = findParam(new CloseTrigger().description.properties, 'event');
	for (const option of event.options) assert.doesNotMatch(option.name, /^on\b/i);
	const published = event.options.find((o) => o.value === 'custom_activity_published');
	assert.equal(published.name, 'Custom Activity Instance Published');
	assert.equal(event.options.length, 47);
});

// Record "Create Custom Activity Instance: Created by User, status and pinned options".
const createActivity = (additionalFields) =>
	runWithRecorder({
		resource: 'customActivity',
		operation: 'create',
		customActivityLeadId: 'lead_1',
		activityTypeId: 'actitype_1',
		additionalFields,
		customFields: { mappingMode: 'defineBelow', value: { cf_1: 'Yes' } },
	});

test('Create Custom Activity: offers creator, pinned and status, on create only', () => {
	const fields = findParam(new Close().description.properties, 'additionalFields', 'customActivity', 'create');
	for (const name of ['created_by', 'pinned', 'status']) {
		const option = fields.options.find((o) => o.name === name);
		assert.ok(option, name + ' missing');
		assert.deepEqual(option.displayOptions.show['/operation'], ['create']);
	}
	const status = fields.options.find((o) => o.name === 'status');
	assert.deepEqual(status.options.map((o) => o.value), ['draft', 'published']);
});

test('Create Custom Activity request: sends creator, draft status and pinned', async () => {
	const calls = await createActivity({
		activity_at: '2026-12-31T10:00:00Z', created_by: 'user_2', pinned: true, status: 'draft',
	});
	assert.equal(calls.length, 1);
	assert.equal(calls[0].method, 'POST');
	assert.equal(calls[0].endpoint, '/activity/custom/');
	assert.deepEqual(calls[0].body, {
		activity_at: '2026-12-31T10:00:00Z',
		lead_id: 'lead_1',
		custom_activity_type_id: 'actitype_1',
		created_by: 'user_2',
		user_id: 'user_2',
		status: 'draft',
		pinned: true,
		'custom.cf_1': 'Yes',
	});
});

test('Create Custom Activity request: existing workflows send nothing new', async () => {
	const [call] = await createActivity({ activity_at: '2026-12-31T10:00:00Z' });
	assert.deepEqual(Object.keys(call.body).sort(), ['activity_at', 'custom.cf_1', 'custom_activity_type_id', 'lead_id']);
});

// Record "Get Many Opportunity": filter by opportunity custom fields and value.
async function getOpportunities(params, opportunities) {
	const queries = [];
	const original = generic.closeApiRequest;
	generic.closeApiRequest = async (_method, endpoint, _body, qs) => {
		assert.equal(endpoint, '/opportunity/');
		queries.push(qs);
		const skip = qs._skip || 0;
		return {
			data: opportunities.slice(skip, skip + qs._limit),
			has_more: skip + qs._limit < opportunities.length,
		};
	};
	try {
		const context = fakeContext({ resource: 'opportunity', operation: 'getAll', returnAll: false, limit: 50, ...params });
		const [items] = await new Close().execute.call(context);
		return { queries, ids: items.map((item) => item.json.id) };
	} finally {
		generic.closeApiRequest = original;
	}
}

const byField = (fieldId, value) => ({ customFieldFilters: { conditions: [{ fieldId, value }] } });

test('Get Many Opportunities: offers custom field and value filters', () => {
	const props = new Close().description.properties;
	assert.ok(findParam(props, 'customFieldFilters', 'opportunity', 'getAll'));
	const names = optionNames(findParam(props, 'opportunityFilters', 'opportunity', 'getAll'));
	assert.deepEqual(names, ['lead_id', 'value_max', 'value_min', 'status_type', 'user_id']);
});

test('Get Many Opportunities: matches custom fields and the value range together', async () => {
	const opportunities = [
		{ id: 'a', value: 500, 'custom.cf_1': 'Gold' },
		{ id: 'b', value: 100, 'custom.cf_1': 'Gold' },
		{ id: 'c', value: 900, 'custom.cf_1': ['Silver', 'Gold'] },
		{ id: 'd', value: 500, 'custom.cf_1': 'Silver' },
		{ id: 'e', value: null, 'custom.cf_1': 'Gold' },
		{ id: 'f', value: 901, 'custom.cf_1': 'Gold' },
	];
	const range = { opportunityFilters: { value_min: 500, value_max: 900 } };
	assert.deepEqual((await getOpportunities({ ...byField('cf_1', 'Gold'), ...range }, opportunities)).ids, ['a', 'c']);
	assert.deepEqual((await getOpportunities(byField('cf_1', 'Gold'), opportunities)).ids, ['a', 'b', 'c', 'e', 'f']);
	assert.deepEqual((await getOpportunities({ opportunityFilters: { value_max: 100 } }, opportunities)).ids, ['b']);
});

test('Get Many Opportunities: keeps reading pages until the limit is filled with matches', async () => {
	const opportunities = Array.from({ length: 450 }, (_, n) => ({ id: n, value: 1, 'custom.cf_n': n % 100 === 99 ? 7 : 0 }));
	const limited = await getOpportunities(
		{ ...byField('cf_n', '7'), limit: 2, opportunityFilters: { lead_id: 'lead_1', status_type: ['active', 'won'] } },
		opportunities,
	);
	assert.deepEqual(limited.ids, [99, 199]);
	assert.deepEqual(limited.queries, [0, 100].map((_skip) => ({
		lead_id: 'lead_1', status_type__in: 'active,won', _skip, _limit: 100,
	})));
	const all = await getOpportunities({ ...byField('cf_n', '7'), returnAll: true }, opportunities);
	assert.deepEqual(all.ids, [99, 199, 299, 399]);
});

test('Get Many Opportunities: without the new filters the request is unchanged', async () => {
	const result = await getOpportunities({ opportunityFilters: { user_id: 'user_1' } }, [{ id: 'a' }]);
	assert.deepEqual(result.queries, [{ user_id: 'user_1', _limit: 50 }]);
	assert.deepEqual(result.ids, ['a']);
});

// Record "Opportunity modules - contact_id": optional contact on create, update and upsert.
test('Opportunity: Contact ID is offered and sent on create, update and create-or-update', async () => {
	const props = new Close().description.properties;
	const base = { resource: 'opportunity', leadId: 'lead_1', opportunityId: 'oppo_1', pipelineId: 'pipe_1' };
	const expected = {
		create: ['POST', '/opportunity/'],
		update: ['PUT', '/opportunity/oppo_1/'],
		upsert: ['POST', '/opportunity/'],
	};
	for (const [operation, target] of Object.entries(expected)) {
		assert.ok(optionNames(findParam(props, 'additionalFields', 'opportunity', operation)).includes('contact_id'));
		const calls = await runWithRecorder({ ...base, operation, additionalFields: { contact_id: 'cont_1', note: 'Hi' } });
		const write = calls.at(-1);
		assert.deepEqual([write.method, write.endpoint], target);
		assert.equal(write.body.contact_id, 'cont_1');
		assert.equal(write.body.note, 'Hi');

		// An empty value, e.g. from an expression, is left out.
		const empty = (await runWithRecorder({ ...base, operation, additionalFields: { contact_id: '', note: 'Hi' } })).at(-1);
		assert.ok(!('contact_id' in empty.body));
		assert.equal(empty.body.note, 'Hi');
	}
});

// Record "Send an email module needs to retrieve all template IDs": the dropdown stopped at Close's first page.
test('Send an Email: the template dropdown lists the templates of every page', async () => {
	const templates = Array.from({ length: 250 }, (_, n) => ({ id: 'tmpl_' + n, name: 'Template ' + n }));
	const load = async (available) => {
		const skips = [];
		const context = {
			getNode: () => ({ name: 'Close', type: 'close' }),
			helpers: {
				httpRequestWithAuthentication: async (_credential, { method, url, qs = {} }) => {
					assert.deepEqual([method, url], ['GET', 'https://api.close.com/api/v1/email_template/']);
					const { _skip = 0, _limit = 100 } = qs;
					skips.push(_skip);
					return { data: available.slice(_skip, _skip + _limit), has_more: _skip + _limit < available.length };
				},
			},
		};
		return { options: await new Close().methods.loadOptions.getEmailTemplates.call(context), skips };
	};

	const many = await load(templates);
	assert.deepEqual(many.options, templates.map(({ id, name }) => ({ name, value: id })));
	assert.deepEqual(many.skips, [0, 100, 200]);

	const few = await load(templates.slice(0, 3));
	assert.equal(few.options.length, 3);
	assert.deepEqual(few.skips, [0]);
	assert.deepEqual((await load([])).options, []);
});
