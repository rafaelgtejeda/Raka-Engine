# Mobile SDK roadmap

Official SDKs: @raka/react-native and raka_flutter. React web integration: @raka/react. Names are provisional pending package registry availability.

Define a versioned scene and asset format, runtime lifecycle and event protocol shared across platforms. Evaluate embedded web runtime versus native rendering adapters with measured performance; Flutter cannot directly import the TypeScript core. Keep platform APIs behind adapters. Support touch, gestures, lifecycle pause/resume, audio, storage, assets, viewport resize, and accessible host controls. Provide sample applications, API documentation and integration guides. Target Android and iOS first; evaluate Flutter desktop and web separately. Add unit, integration, E2E, visual regression, lifecycle, memory and performance tests on supported devices. Do not declare platform support until builds and tests pass. No changes to the separate Katia game repository.
