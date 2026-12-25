// Expo config plugin: takes out of the release app the permissions Expo's template asks for and
// this app does not use. Debug builds keep them: they load the code from Metro over the network.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const UNUSED = [
  'android.permission.INTERNET',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
];

/** A manifest only for the release build: it wins over the main one and over the libraries'. */
function releaseManifest() {
  const lines = UNUSED.map(
    (name) => `  <uses-permission android:name="${name}" tools:node="remove"/>`,
  );
  return `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
${lines.join('\n')}
</manifest>
`;
}

function withReleasePermissions(config) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const folder = path.join(modConfig.modRequest.platformProjectRoot, 'app/src/release');
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, 'AndroidManifest.xml'), releaseManifest());
      return modConfig;
    },
  ]);
}

module.exports = withReleasePermissions;
module.exports.releaseManifest = releaseManifest;
