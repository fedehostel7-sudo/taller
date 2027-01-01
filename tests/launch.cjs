const {chromium,webkit}=require('playwright');
module.exports = async function (engine) {
 if(engine==='webkit'){const b=await webkit.launch();console.log('WebKit',b.version());return b;}
 const chrome=engine==='chrome';
 const options={headless:!chrome, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']};
 if(chrome) {
  if(process.env.CHROME_PATH)options.executablePath=process.env.CHROME_PATH;
  else options.channel='chrome';
 } else if(process.env.SHELL_PATH)options.executablePath=process.env.SHELL_PATH;
 const b=await chromium.launch(options);
 console.log(chrome?'Google Chrome (headed)':'Chromium Headless Shell',b.version());
 return b;
}
