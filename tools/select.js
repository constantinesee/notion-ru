// Picks the "core" everyday-UI subset of work/en.json and splits it into batches in work/in/.
// Usage: node tools/select.js [--write]
const fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..', 'work');
const o = JSON.parse(fs.readFileSync(path.join(W, 'en.json'), 'utf8')).messages;
const BATCH = 450;
const deny = /email|^\[DO NOT|^WT$|^workflows?$|^gtm|^nbo|^creatorProfile|^developerPortal|^auditlog|^organization|^orgConsole|^admin|^settingsConsole|^marketplace|^allTimeZones|^mobile|^ios|^android|^scim|^saml|^enterprise|^salesforce|^accountSidebar|^pitCrew|^partner|^affiliate|^invoice|^legal|^dataRetention|^trustCenter|^identity|^discoverConnect|^agentServiceThread|^aiCommandCenter|^customAgent|^worker|^mcp|^security|^customAdminRoles|^pricingGrid|^plansPage|^subscriptions|^appTemplates|^externalDatabaseSync|^aiUsage|^aiInference|^aiTranscript|^sites|^selfHealingWiki|^ConnectMcp|^skillsPage|^pushNotifications|^translation$|^customBlock|^pageCover$|^templateHelpers|^inApp$|Import$|^asana|^jira|^github|^slack|^zoom|^gdrive|^sharepoint|^confluence|^trello|^monday|^evernote|^hubspot|^stripe|^survey|^dynamicSurvey|^referral|^student|^education|^startup|^checkout|^billing|^payment|^credits?|^tax|^contentSearch|^dlp|^domain|^sso|^provision|^aiSettings|^aiConnectors|^aiLandingPage|^aiWorkflow|^aiExperience|^aiCredit|^newAgentModal|^publicApi|^workspaceAnalytics|^spaceAnalytics|^spaceSubscription|^notinoAction|^notionMail|^personalAgent|^templateSubmission|^templateCreator|^webhook|^aimn|^meetingNotesOnboardingV2|^CollectionTypedDatabaseMigration|^userConnectionsSettings|^workspaceConnections|^spaceIntegrationSettings|^databaseAgent|^notionAiProvider|^updateRetention|^guestUpsell|^sidebarTrial|^workspaceDiscovery|^notionTrigger|^propertyTrigger|^collectionSettingsLinkedEvents|^languagePicker/i;
const allow = /^(sidebar|topbar|action|actions|newBlock|database|db|collection|property|properties|filter|sort|group|view|table|board|calendar|timeline|gallery|list|chart|form|forms|page|block|text|editor|slash|mention|comment|comments|discussion|share|shareMenu|permission|permissions|search|universalSearch|quickFind|trash|favorite|favorites|history|versionHistory|import|export|setting|settings|mySettings|profileSettings|spaceSettings|spaceBasicSettings|spaceSettingsSidebar|notification|notifications|inbox|activity|update|updates|template|templates|emoji|icon|cover|color|colour|date|dateTime|reminder|formula|formulas|relation|rollup|button|toggle|callout|code|embed|file|filePreview|image|video|audio|bookmark|link|toc|synced|column|divider|equation|login|signup|onboarding|reimaginedOnboarding|fullPageError|keyboardShortcuts|tooltip|menu|dialog|confirm|error|errors|transactionErrors|offline|home|library|meeting|meetings|ai|layout|layouts|teamspace|teamspaces|team|member|members|invite|guest|guests|help|tab|tabs|desktop|electron|window|sync|undo|move|duplicate|delete|rename|lock|peek|sidePeek|breadcrumb|backlink|backlinks|wiki|verification|pdf|print|upload|download|select|multiSelect|status|person|people|user|checkbox|number|url|phone|created|lastEdited|id|unique|title|heading|todo|bullet|numbered|quote|tableBlock|simpleTable|tableOfContents|linkPreview|web|clipper|workspace|space|account|profile|language|appearance|theme|general|common|shared|global|generic|misc|label|labels|time|timezone|week|month|day|year|today|recents|recent|private|public|publish|automations?|customize|customise|more|new|create|add|open|close|cancel|save|done|ok|yes|no|loading|empty|placeholder|drag|drop|copy|paste|cut|selection|turnInto|transclusion|subitems|dependencies|sprint|task|tasks|project|projects|document|documents|note|notes|journal|feed|map|dashboard|unsaved|conflict|restore|archive|unarchive|analytics|pageAnalytics|suggest|suggestion|suggestions|spell|find|replace|zoom|font|size|width|fullWidth|smallText|customFonts?|pageCustomization|pageOptions|pageMenu|pageHeader|pageView|pageViewBlock|pageIcon|iconPicker|emojiPicker|mediaPicker|datePicker|colorPicker|picker)/i;
const sel = [];
let c = 0;
for (const [k, v] of Object.entries(o)) {
  const p = k.split('.')[0];
  if (!deny.test(p) && allow.test(p)) { sel.push([k, v]); c += v.length; }
}
sel.sort((a, b) => a[0].toLowerCase() < b[0].toLowerCase() ? -1 : 1);
const nb = Math.ceil(sel.length / BATCH);
console.log('selected', sel.length, 'of', Object.keys(o).length, '| chars', c, '| batches', nb);
if (process.argv.includes('--write')) {
  for (let i = 0; i < nb; i++) {
    const name = String(i + 1).padStart(3, '0') + '.json';
    const part = Object.fromEntries(sel.slice(i * BATCH, (i + 1) * BATCH));
    fs.writeFileSync(path.join(W, 'in', name), JSON.stringify(part, null, 1));
  }
  console.log('written to work/in');
}
