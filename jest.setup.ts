import 'react-native-gesture-handler/jestSetup';

// Reanimated and Worklets need their native runtime. Reanimated's Jest resolver (set in the Jest
// config in package.json) loads its JavaScript implementation, and the mock below gives Gesture
// Handler the UI runtime holder that Worklets only has on a device.
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));

// Root window background colour is native.
jest.mock('expo-system-ui', () => ({
  setBackgroundColorAsync: jest.fn(() => Promise.resolve()),
}));

// Vibration is native. Tests only watch which calls the code makes.
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// Skia draws with native code. Under Jest the canvas is a plain view, its shapes draw nothing,
// and a path builder only counts what is written to it; the geometry is tested on its own.
jest.mock('@shopify/react-native-skia', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const builder = () => {
    const self = {
      moveTo: () => self,
      lineTo: () => self,
      close: () => self,
      addCircle: () => self,
      addPath: () => self,
      setFillType: () => self,
      detach: () => ({}),
    };
    return self;
  };
  return {
    __esModule: true,
    Canvas: View,
    Group: ({ children }: { children: unknown }) => children,
    Circle: () => null,
    Path: () => null,
    Rect: () => null,
    LinearGradient: () => null,
    FillType: { Winding: 0, EvenOdd: 1 },
    Skia: { PathBuilder: { Make: builder } },
    rect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
    vec: (x: number, y: number) => ({ x, y }),
  };
});
