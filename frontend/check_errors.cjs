const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', error => {
    console.log('BROWSER ERROR:', error.message);
    console.log('STACK:', error.stack);
  });
  page.on('requestfailed', request => console.log('BROWSER REQUEST FAILED:', request.url(), request.failure().errorText));

  try {
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 10000 });
    const content = await page.content();
    console.log('PAGE CONTENT LENGTH:', content.length);
    if (content.includes('Something went wrong')) {
      console.log('ERROR BOUNDARY TRIGGERED');
    }
  } catch (err) {
    console.error('PUPPETEER ERROR:', err);
  } finally {
    await browser.close();
  }
})();
