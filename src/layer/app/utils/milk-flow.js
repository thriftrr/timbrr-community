// MILK (LUCI): "How this works", the four steps of buying here, shown across
// the top of the bag (milk_bag, on step 1) and of the order page (milk_ticket,
// on step 2): send the order, pay on Venmo, Micah checks the amount, then it
// ships, is picked up or the files are emailed (the fourth step's words follow
// how the order is delivered). Both blocks keep their own copy of the words in
// a `flow` group shaped by milkFlowSchema.
export const MILK_FLOW_DEFAULT = {
 s1_title: 'Send the order',
 s1_text: 'Fill this in and send it. No card, nothing is charged here.',
 s2_title: 'Pay on Venmo',
 s2_text: 'Next screen: the exact total and my Venmo. Put your order number in the note.',
 s3_title: 'I check the amount',
 s3_text: 'I get an email, match your Venmo to the order number and check it’s the full total.',
 ship_title: 'It ships',
 ship_text: 'Packed and posted once it all checks out.',
 pickup_title: 'You pick it up',
 pickup_text: 'I message you a time once it all checks out.',
 digital_title: 'Files emailed',
 digital_text: 'Sent to your email once it all checks out.',
};

export const milkFlowSchema = (z) =>
 z
  .object(Object.fromEntries(Object.entries(MILK_FLOW_DEFAULT).map(([key]) => [key, z.string().max(key.endsWith('_title') ? 40 : 200).default('')])))
  .default({ ...MILK_FLOW_DEFAULT });

export const MILK_FLOW_FIELDS = [
 { key: 's1_title', label: 'Step 1', widget: 'text', inline: true },
 { key: 's1_text', label: 'Step 1 words', widget: 'textarea', inline: true },
 { key: 's2_title', label: 'Step 2', widget: 'text', inline: true },
 { key: 's2_text', label: 'Step 2 words', widget: 'textarea', inline: true },
 { key: 's3_title', label: 'Step 3', widget: 'text', inline: true },
 { key: 's3_text', label: 'Step 3 words', widget: 'textarea', inline: true },
 { key: 'ship_title', label: 'Step 4, shipped', widget: 'text', inline: true },
 { key: 'ship_text', label: 'Step 4 words, shipped', widget: 'textarea', inline: true },
 { key: 'pickup_title', label: 'Step 4, picked up', widget: 'text', inline: true },
 { key: 'pickup_text', label: 'Step 4 words, picked up', widget: 'textarea', inline: true },
 { key: 'digital_title', label: 'Step 4, files only', widget: 'text', inline: true },
 { key: 'digital_text', label: 'Step 4 words, files only', widget: 'textarea', inline: true },
];

// The four steps, the fourth by how it's delivered: [{ n, title, text, path }].
// `path` is the field each word lives in (flow.s1_title…), for the canvas.
export function milkFlowSteps(flow, delivery = 'ship') {
 const f = { ...MILK_FLOW_DEFAULT, ...(flow && typeof flow === 'object' ? flow : {}) };
 const last = ['ship', 'pickup', 'digital'].includes(delivery) ? delivery : 'ship';
 return [
  ['s1', 1],
  ['s2', 2],
  ['s3', 3],
  [last, 4],
 ].map(([key, n]) => ({ n, title: String(f[`${key}_title`] ?? ''), text: String(f[`${key}_text`] ?? ''), titleField: `flow.${key}_title`, textField: `flow.${key}_text` }));
}
