const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + require('path').join(__dirname, 'resume.html'));
  await p.evaluate(() => document.fonts.ready);
  const h = await p.evaluate(() => document.querySelector('.page').getBoundingClientRect().height);
  console.log('content height px', h, 'limit', (297-28)/25.4*96);
  await p.pdf({ path: require('path').join(__dirname, '..', 'public', 'resume.pdf'), format: 'A4', preferCSSPageSize: true, printBackground: true });
  await b.close();
})();
