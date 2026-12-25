const { darkNavigationBar } = require('./withDarkNavigationBar');

const theme = (item) => ({
  resources: {
    style: [{ $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' }, item }],
  },
});
const valuesOf = (styles) =>
  Object.fromEntries(styles.resources.style[0].item.map((item) => [item.$.name, item._]));

describe('darkNavigationBar', () => {
  it('takes the veil off the button bar and asks for light buttons, keeping the rest', () => {
    const styles = darkNavigationBar(theme([{ $: { name: 'colorPrimary' }, _: '#023c69' }]));

    expect(valuesOf(styles)).toEqual({
      colorPrimary: '#023c69',
      'android:enforceNavigationBarContrast': 'false',
      'android:windowLightNavigationBar': 'false',
    });
  });

  it('changes nothing the second time', () => {
    const once = darkNavigationBar(theme([]));
    const values = valuesOf(once);

    expect(valuesOf(darkNavigationBar(once))).toEqual(values);
    expect(once.resources.style[0].item).toHaveLength(2);
  });
});
