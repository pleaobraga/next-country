import { redirectSystemPath } from './links';

describe('redirectSystemPath', () => {
  it('opens the globe for any link that starts the app', () => {
    for (const path of ['/', 'nextcountry://', 'nextcountry:///paises', 'nextcountry://nada/x']) {
      expect(redirectSystemPath({ path, initial: true })).toBe('/');
    }
  });

  it('leaves the app where it is when it was already open', () => {
    expect(redirectSystemPath({ path: 'nextcountry:///paises', initial: false })).toBeNull();
  });
});
