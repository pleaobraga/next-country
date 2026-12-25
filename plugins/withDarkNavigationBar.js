// Expo config plugin: keeps Android's button bar dark. Android lays a light veil under the buttons
// when the phone is in light mode, and React Native asks for it unless the theme says otherwise.
// Without the veil the app's own dark background shows there, under light buttons.
const { withAndroidStyles, AndroidConfig } = require('expo/config-plugins');

const ITEMS = {
  'android:enforceNavigationBarContrast': 'false',
  'android:windowLightNavigationBar': 'false',
};

/** The app's styles with the button bar settled in its main theme. */
function darkNavigationBar(styles) {
  return Object.entries(ITEMS).reduce(
    (xml, [name, value]) =>
      AndroidConfig.Styles.assignStylesValue(xml, {
        add: true,
        parent: AndroidConfig.Styles.getAppThemeGroup(),
        name,
        value,
      }),
    styles,
  );
}

function withDarkNavigationBar(config) {
  return withAndroidStyles(config, (modConfig) => {
    modConfig.modResults = darkNavigationBar(modConfig.modResults);
    return modConfig;
  });
}

module.exports = withDarkNavigationBar;
module.exports.darkNavigationBar = darkNavigationBar;
