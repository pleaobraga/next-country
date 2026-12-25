const { releaseManifest } = require('./withReleasePermissions');

describe('releaseManifest', () => {
  it('removes the permissions the app does not use, and only those', () => {
    const removed = [...releaseManifest().matchAll(/name="([^"]+)" tools:node="remove"/g)].map(
      (match) => match[1],
    );

    expect(removed).toEqual([
      'android.permission.INTERNET',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]);
    // The app vibrates when a country is marked.
    expect(releaseManifest()).not.toContain('VIBRATE');
  });
});
