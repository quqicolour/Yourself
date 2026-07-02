App({
  globalData: {
    userInfo: null,
  },

  onLaunch() {
    const systemInfo = tt.getSystemInfoSync();
    console.log('system:', systemInfo.platform, systemInfo.version);
  },
});
