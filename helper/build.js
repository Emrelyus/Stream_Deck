// DeckHelper.cs'i Windows'un içindeki .NET Framework derleyicisiyle derler. Ek kurulum gerekmez.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'DeckHelper.cs');
const exe = path.join(__dirname, 'DeckHelper.exe');
const win = process.env.SystemRoot || 'C:\\Windows';
const fw = path.join(win, 'Microsoft.NET', 'Framework64', 'v4.0.30319');
const meta = path.join(win, 'System32', 'WinMetadata');

module.exports = function build() {
  if (fs.existsSync(exe) && fs.statSync(exe).mtimeMs >= fs.statSync(src).mtimeMs) return exe;
  console.log('Yardımcı program derleniyor...');
  const refs = ['System.Management.dll', 'System.Web.Extensions.dll', 'System.Windows.Forms.dll', 'System.Drawing.dll', 'Microsoft.CSharp.dll',
    path.join(fw, 'WPF', 'UIAutomationClient.dll'), path.join(fw, 'WPF', 'UIAutomationTypes.dll'),
    path.join(fw, 'System.Runtime.dll'), path.join(fw, 'System.Runtime.WindowsRuntime.dll'),
    path.join(meta, 'Windows.Media.winmd'), path.join(meta, 'Windows.Foundation.winmd')];
  try {
    execFileSync(path.join(fw, 'csc.exe'), ['/nologo', '/utf8output', '/codepage:65001', '/optimize', '/platform:x64', '/target:exe',
      '/out:' + exe, ...refs.map(r => '/r:' + r), src], { stdio: 'pipe', windowsHide: true });
  } catch (e) {
    throw new Error('Derleme başarısız:\n' + (e.stdout || e.message));
  }
  return exe;
};
if (require.main === module) console.log(module.exports());
