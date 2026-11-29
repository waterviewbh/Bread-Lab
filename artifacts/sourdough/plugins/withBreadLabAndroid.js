const fs = require("fs");
const path = require("path");
const {
  withAndroidManifest,
  withAndroidStyles,
  withAppBuildGradle,
  withDangerousMod,
  withMainApplication,
} = require("@expo/config-plugins");

const PACKAGE = "com.waterviewbakehouse.breadlab";
const ACTIVITY = `${PACKAGE}.ShareReceiverActivity`;
const SOURCE_FILES = [
  "ShareReceiverActivity.kt",
  "ShareReceiverData.kt",
  "ShareReceiverDataExtractor.kt",
  "StagedShareBridgeModule.kt",
  "StagedShareBridgePackage.kt",
];
const ANDROID_NAME = "android:name";

async function copyShareSources(projectRoot, platformProjectRoot) {
  const sourceDir = path.join(projectRoot, "native", "share");
  const targetDir = path.join(
    platformProjectRoot, "app", "src", "main", "java", ...PACKAGE.split(".")
  );
  await fs.promises.mkdir(targetDir, { recursive: true });
  for (const name of SOURCE_FILES) {
    await fs.promises.copyFile(path.join(sourceDir, name), path.join(targetDir, name));
  }
}

function addShareActivity(manifest) {
  const application = manifest.manifest.application?.[0];
  if (!application) throw new Error("Android manifest has no application element");
  const activities = application.activity || [];
  const shareActivities = activities.filter((activity) =>
    [ACTIVITY, ".ShareReceiverActivity"].includes(activity.$?.[ANDROID_NAME])
  );
  const activity = shareActivities[0] || { $: {} };
  activity.$ = {
    ...activity.$,
    [ANDROID_NAME]: ACTIVITY,
    "android:theme": "@style/Theme.BreadLab.TransparentShare",
    "android:exported": "true",
    "android:excludeFromRecents": "true",
    "android:noHistory": "true",
  };
  activity["intent-filter"] = [{
    action: [{ $: { [ANDROID_NAME]: "android.intent.action.SEND" } }],
    category: [{ $: { [ANDROID_NAME]: "android.intent.category.DEFAULT" } }],
    data: [{ $: { "android:mimeType": "text/plain" } }],
  }];
  application.activity = [
    ...activities.filter((candidate) => !shareActivities.includes(candidate)),
    activity,
  ];
  return manifest;
}

function addShareTheme(styles) {
  const existing = styles.resources.style || [];
  const theme = {
    $: {
      name: "Theme.BreadLab.TransparentShare",
      parent: "Theme.AppCompat.DayNight.NoActionBar",
    },
    item: [
      { $: { name: "android:windowIsTranslucent" }, _: "true" },
      { $: { name: "android:windowBackground" }, _: "@android:color/transparent" },
      { $: { name: "android:windowContentOverlay" }, _: "@null" },
      { $: { name: "android:windowNoTitle" }, _: "true" },
      { $: { name: "android:windowIsFloating" }, _: "true" },
      { $: { name: "android:backgroundDimEnabled" }, _: "false" },
    ],
  };
  styles.resources.style = [
    ...existing.filter((style) => style.$?.name !== theme.$.name),
    theme,
  ];
  return styles;
}

function addSharePackage(contents) {
  const registration = "add(StagedShareBridgePackage())";
  if (contents.includes(registration)) return contents;
  const anchor = "PackageList(this).packages.apply {";
  if (!contents.includes(anchor)) {
    throw new Error("Could not find React Native package registration in MainApplication");
  }
  return contents.replace(anchor, `${anchor}\n              ${registration}`);
}

function useOptimizedProguard(contents) {
  const oldDefault = 'getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro"';
  const optimized = 'getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"';
  if (contents.includes(optimized)) return contents;
  if (!contents.includes(oldDefault)) {
    throw new Error("Could not find expected release ProGuard configuration");
  }
  return contents.replace(oldDefault, optimized);
}

function withBreadLabAndroid(config) {
  if (config.android?.package !== PACKAGE) {
    throw new Error(`Bread Lab native share sources require Android package ${PACKAGE}`);
  }

  config = withDangerousMod(config, ["android", async (mod) => {
    await copyShareSources(mod.modRequest.projectRoot, mod.modRequest.platformProjectRoot);
    return mod;
  }]);

  config = withAndroidManifest(config, (mod) => {
    mod.modResults = addShareActivity(mod.modResults);
    return mod;
  });

  config = withAndroidStyles(config, (mod) => {
    mod.modResults = addShareTheme(mod.modResults);
    return mod;
  });

  config = withMainApplication(config, (mod) => {
    if (mod.modResults.language !== "kt") {
      throw new Error("Bread Lab native share registration requires Kotlin MainApplication");
    }
    mod.modResults.contents = addSharePackage(mod.modResults.contents);
    return mod;
  });

  config = withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = useOptimizedProguard(mod.modResults.contents);
    return mod;
  });

  return config;
}

module.exports = withBreadLabAndroid;
module.exports.testHooks = {
  copyShareSources,
  addShareActivity,
  addShareTheme,
  addSharePackage,
  useOptimizedProguard,
};
