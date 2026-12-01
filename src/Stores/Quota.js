function onOfflineModeEnabled(amountOfSpaceNeeded) {
  navigator.storageQuota !== undefined
    ? navigator.storageQuota
        .queryInfo('persistent')
        .then(function (storageInfo) {
          var availableSpace = storageInfo.quota - storageInfo.usage;
          if (availableSpace >= amountOfSpaceNeeded) {
            console.info('Storage info! ', storageInfo);
            return storageInfo;
          }
          return navigator.storageQuota.requestPersistentQuota(amountOfSpaceNeeded + storageInfo.usage);
        })
        .then(
          function (storageInfo) {
            console.info('Storage info! ', storageInfo);
            prepareForOfflineMode(storageInfo.quota - storageInfo.usage);
          },
          function (error) {
            console.error('Storage space error! ', error);
          }
        )
    : console.log('storageQuota is not available.');
}
// onOfflineModeEnabled('250M');

export default onOfflineModeEnabled;
