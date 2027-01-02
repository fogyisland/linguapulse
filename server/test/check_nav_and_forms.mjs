import { renderLandingHtml, getPortalScript } from '../src/web_page.js';

const html = renderLandingHtml();
// Client script now ships as a content-hashed external bundle; read the same
// source the browser receives.
const script = getPortalScript();

// 1. Password fields must live inside a <form>.
const forms = html.match(/<form[\s\S]*?<\/form>/g) || [];
const pwdInputs = html.match(/<input[^>]*type="password"[^>]*>/g) || [];
const outside = pwdInputs.filter((input) => {
  const id = input.match(/id="([^"]+)"/)?.[1] ?? '';
  return !forms.some((form) => form.includes(`id="${id}"`));
});
console.log('password inputs:', pwdInputs.length, '| outside <form>:', outside.length);
if (outside.length > 0) process.exit(1);

// 1b. Sign-in is a standalone page (`/login`): the tab panel must own the
// auth form controls (no duplicate IDs, no modal markup, no inline login form
// inside the profile card).
const loginStart = html.indexOf('id="tab-login"');
const loginSection = loginStart >= 0 ? html.slice(html.lastIndexOf('<section', loginStart)) : '';
const loginEnd = loginSection.indexOf('</section>');
const loginHtml = loginEnd >= 0 ? loginSection.slice(0, loginEnd) : '';
const authFormMatch = loginHtml.match(/<form[^>]*id="authForm"[\s\S]*?<\/form>/);
const authFormHtml = authFormMatch ? authFormMatch[0] : '';
const requiredAuthControls = ['usernameInput', 'passwordInput', 'passwordConfirmInput', 'loginBtn', 'registerBtn', 'authStatus'];
const missingAuthControls = requiredAuthControls.filter((id) => !authFormHtml.includes(`id="${id}"`));
const uniqueAuthIds = [
  'tab-login', 'authForm', 'usernameInput', 'passwordInput', 'passwordConfirmInput',
  'loginBtn', 'registerBtn', 'authStatus', 'authTogglePassword', 'authConfirmField',
  'authTabLogin', 'authTabRegister', 'authSwitchHint', 'authSwitchBtn',
];
const duplicateAuthIds = uniqueAuthIds.filter((id) => {
  const count = (html.match(new RegExp(`id="${id}"`, 'g')) || []).length;
  return count !== 1;
});
const hasAuthTabs = loginHtml.includes('id="authTabLogin"') && loginHtml.includes('id="authTabRegister"');
const hasAuthModalMarkup = /id="authModal"|auth-modal-backdrop/.test(html) || /role="dialog"|aria-modal=|auth-modal-close/.test(loginHtml);
const profileStart = html.indexOf('id="tab-profile"');
const profileEnd = profileStart >= 0 ? html.indexOf('</section>', profileStart) : -1;
const profileHtml = profileStart >= 0 && profileEnd >= 0 ? html.slice(profileStart, profileEnd) : '';
const inlineLoginControlsInProfile = /id="authBox"|id="authForm"|id="usernameInput"|id="passwordInput"|id="passwordConfirmInput"|id="loginBtn"|id="registerBtn"|id="authStatus"/.test(profileHtml);
// profileBox (the CEFR assessment view) moved to the archive workspace; the
// profile page is now the config centre and must own its config grid.
const hasProfileBox = html.includes('id="profileBox"');
const hasProfileConfigGrid = profileHtml.includes('id="profileConfigGrid"');
console.log(
  'auth page: section=' + Boolean(loginHtml) +
    ' | form=' + Boolean(authFormHtml) +
    ' | tabs=' + hasAuthTabs +
    ' | missing controls=' + (missingAuthControls.join(',') || 'none') +
    ' | duplicate ids=' + (duplicateAuthIds.join(',') || 'none') +
    ' | legacy modal=' + hasAuthModalMarkup +
    ' | inline login form in profile=' + inlineLoginControlsInProfile +
    ' | profile config grid=' + hasProfileConfigGrid,
);
if (
  !loginHtml ||
  !authFormHtml ||
  missingAuthControls.length ||
  duplicateAuthIds.length ||
  !hasAuthTabs ||
  hasAuthModalMarkup ||
  inlineLoginControlsInProfile ||
  !hasProfileBox ||
  !hasProfileConfigGrid
) {
  console.error('auth page gate failed');
  process.exit(1);
}

// 2. Favicon must be embedded (no request -> no 401).
console.log('favicon embedded:', html.includes('rel="icon" href="data:image/svg+xml'));

// 3. currentRate must no longer be referenced anywhere.
console.log('currentRate references:', (html.match(/currentRate/g) || []).length);

// 4. Nav: primary destinations stay in the top nav strip, while the personal
// workspaces (profile/account) must live only in the signed-in account
// dropdown; the mobile bottom nav intentionally mirrors a subset.
const tabOrder = script.match(/const TAB_ORDER = \[(.*?)\];/)?.[1] || '';
const order = [...tabOrder.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
// 18 workspaces: overview, daily, curriculum, vocabulary, wordlists,
// wordsprint, wordbook, stories, scenes, dictation, speaking, profile,
// account, download, donate, help, about, admin. Keep in sync with the
// server-side PORTAL_TABS in web_page.js (the cloud tests assert both stay
// aligned).
if (order.length !== 18) {
  console.error('TAB_ORDER could not be parsed from the client bundle (got ' + order.length + ' entries)');
  process.exit(1);
}
const headerHtml = html.slice(0, html.indexOf('</header>'));
const navTabsHtml = headerHtml.slice(
  headerHtml.indexOf('id="navTabs"'),
  headerHtml.indexOf('</nav>', headerHtml.indexOf('id="navTabs"'))
);
const menuStart = headerHtml.indexOf('id="userMenuPop"');
const userMenuHtml = menuStart >= 0 ? headerHtml.slice(menuStart) : '';
const topTabs = [...navTabsHtml.matchAll(/data-tab="([a-z]+)"/g)].map((m) => m[1]);
const menuTabs = [...userMenuHtml.matchAll(/data-tab="([a-z]+)"/g)].map((m) => m[1]);
const personalTabs = ['profile', 'account'];
// Overview is the default home page: it is reached via the brand link (`/`)
// and the mobile dock, so it must NOT occupy a slot in the desktop nav strip.
const homeTabs = ['overview'];
const primaryTabs = order.filter((t) => !personalTabs.includes(t) && !homeTabs.includes(t));
const bottomNavHtml = html.slice(html.indexOf('class="bottom-nav"'));
const bottomTabs = [...bottomNavHtml.matchAll(/data-tab="([a-z]+)"/g)].map((m) => m[1]);
const missingTabs = primaryTabs.filter((t) => !topTabs.includes(t));
const leakedTabs = personalTabs.filter((t) => topTabs.includes(t));
const strayHomeTabs = homeTabs.filter((t) => topTabs.includes(t));
const missingMenuTabs = personalTabs.filter((t) => !menuTabs.includes(t));
const brandStart = headerHtml.indexOf('<a class="brand"');
const brandRegion = brandStart >= 0
  ? headerHtml.slice(brandStart, headerHtml.indexOf('id="navTabs"'))
  : '';
const hasHomeBrandLink = /<a\b[^>]*class="brand"[^>]*href="\/"[^>]*data-tab="overview"/.test(brandRegion);
const hasBottomHome = bottomTabs.includes('overview');
// Dictation and speaking are first-class top nav destinations (never hidden in
// a "More" popover): both must be direct nav-tab anchors in the nav strip.
const hasDirectTrainingTabs = ['dictation', 'speaking'].every((tab) =>
  new RegExp('<a class="nav-tab"[^>]*data-tab="' + tab + '"[^>]*href="/' + tab + '"').test(navTabsHtml),
);
// Client download is a public top-level destination too.
const hasDirectDownloadTab = /<a class="nav-tab"[^>]*data-tab="download"[^>]*href="\/download"/.test(navTabsHtml);
// The 初高中词表 catalogue is a public top-level destination as well.
const hasDirectWordListTab = /<a class="nav-tab"[^>]*data-tab="wordlists"[^>]*href="\/wordlists"/.test(navTabsHtml);
// The about page (project structure, author, donation) is public too.
const hasDirectAboutTab = /<a class="nav-tab"[^>]*data-tab="about"[^>]*href="\/about"/.test(navTabsHtml);
// The donate workspace is a public top-level destination in the top nav strip.
const hasDirectDonateTab = /<a class="nav-tab"[^>]*data-tab="donate"[^>]*href="\/donate"/.test(navTabsHtml);
const hasAboutMenuEntry = /data-tab="about"[^>]*href="\/about"/.test(userMenuHtml);
const hasAboutFooterLink = /href="\/about"/.test(html.slice(html.indexOf('class="site-footer"')));
const hasLegacyMorePopover = /navMore|nav-more/.test(html);
// 大学 4-6 级速记 is no longer a nav destination: it lives in the 单词速记
// stage filter together with GRE and TOEFL.
const retiredTabs = ['cetsprint'];
const leakedRetiredTabs = retiredTabs.filter((t) => topTabs.includes(t) || order.includes(t));
const hasRetiredPanel = html.includes('id="tab-cetsprint"');
const sprintStages = [...html.matchAll(/data-stage="([a-z0-9]+)"/g)].map((m) => m[1]);
const requiredSprintStages = ['all', 'junior', 'senior', 'cet46', 'gre', 'toefl'];
const missingSprintStages = requiredSprintStages.filter((stage) => !sprintStages.includes(stage));
console.log('TAB_ORDER:', tabOrder);
console.log('top nav tabs:', topTabs.join(', '), '| missing:', missingTabs.length ? missingTabs.join(', ') : 'none');
console.log('account menu tabs:', menuTabs.join(', '), '| missing:', missingMenuTabs.length ? missingMenuTabs.join(', ') : 'none');
console.log('personal tabs in top nav:', leakedTabs.length ? leakedTabs.join(', ') : 'none');
console.log('default home tab in desktop nav strip:', strayHomeTabs.length ? strayHomeTabs.join(', ') : 'none');
console.log('bottom nav tabs:', bottomTabs.join(', '));
console.log(
  'retired tabs still present:', leakedRetiredTabs.length ? leakedRetiredTabs.join(', ') : 'none',
  '| retired panel:', hasRetiredPanel,
  '| sprint stages:', sprintStages.join(', '),
  '| missing stages:', missingSprintStages.length ? missingSprintStages.join(', ') : 'none',
);
console.log(
  'direct training tabs:', hasDirectTrainingTabs,
  '| direct download tab:', hasDirectDownloadTab,
  '| direct word list tab:', hasDirectWordListTab,
  '| direct about tab:', hasDirectAboutTab,
  '| direct donate tab:', hasDirectDonateTab,
  '| about menu entry:', hasAboutMenuEntry,
  '| about footer link:', hasAboutFooterLink,
  '| legacy more popover:', hasLegacyMorePopover,
);
if (
  missingTabs.length ||
  leakedTabs.length ||
  strayHomeTabs.length ||
  missingMenuTabs.length ||
  !hasHomeBrandLink ||
  !hasBottomHome ||
  !hasDirectTrainingTabs ||
  !hasDirectDownloadTab ||
  !hasDirectWordListTab ||
  !hasDirectAboutTab ||
  !hasDirectDonateTab ||
  !hasAboutMenuEntry ||
  !hasAboutFooterLink ||
  hasLegacyMorePopover ||
  leakedRetiredTabs.length ||
  hasRetiredPanel ||
  missingSprintStages.length
) {
  console.error(
    'nav gate failed | missingTabs=' + JSON.stringify(missingTabs) +
      ' leakedTabs=' + JSON.stringify(leakedTabs) +
      ' strayHomeTabs=' + JSON.stringify(strayHomeTabs) +
      ' missingMenuTabs=' + JSON.stringify(missingMenuTabs) +
      ' hasHomeBrandLink=' + hasHomeBrandLink +
      ' hasBottomHome=' + hasBottomHome +
      ' hasDirectTrainingTabs=' + hasDirectTrainingTabs +
      ' hasDirectDownloadTab=' + hasDirectDownloadTab +
      ' hasDirectWordListTab=' + hasDirectWordListTab +
      ' hasDirectAboutTab=' + hasDirectAboutTab +
      ' hasDirectDonateTab=' + hasDirectDonateTab +
      ' hasAboutMenuEntry=' + hasAboutMenuEntry +
      ' hasAboutFooterLink=' + hasAboutFooterLink +
      ' hasLegacyMorePopover=' + hasLegacyMorePopover +
      ' leakedRetiredTabs=' + JSON.stringify(leakedRetiredTabs) +
      ' hasRetiredPanel=' + hasRetiredPanel +
      ' missingSprintStages=' + JSON.stringify(missingSprintStages),
  );
  process.exit(1);
}

// 5. The hosted client script bundle must still parse.
new Function(script);
console.log('external script parses OK |', Buffer.byteLength(html), 'html bytes |', Buffer.byteLength(script), 'script bytes');
