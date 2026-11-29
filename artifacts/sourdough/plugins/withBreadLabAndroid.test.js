const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { testHooks } = require("./withBreadLabAndroid");

test("copies all canonical native sources and is repeatable", async () => {
  const nativeRoot = fs.mkdtempSync(path.join(os.tmpdir(), "breadlab-share-plugin-"));
  try {
    const projectRoot = path.resolve(__dirname, "..");
    await testHooks.copyShareSources(projectRoot, nativeRoot);
    await testHooks.copyShareSources(projectRoot, nativeRoot);
    const target = path.join(nativeRoot, "app/src/main/java/com/waterviewbakehouse/breadlab");
    for (const name of [
      "ShareReceiverActivity.kt", "ShareReceiverData.kt", "ShareReceiverDataExtractor.kt",
      "StagedShareBridgeModule.kt", "StagedShareBridgePackage.kt",
    ]) {
      assert.deepEqual(
        fs.readFileSync(path.join(target, name)),
        fs.readFileSync(path.join(projectRoot, "native/share", name))
      );
    }
  } finally {
    fs.rmSync(nativeRoot, { recursive: true, force: true });
  }
});

test("adds one SEND text/plain receiver with original activity attributes", () => {
  const manifest = { manifest: { application: [{ activity: [
    { $: { "android:name": ".MainActivity" } },
  ] }] } };
  testHooks.addShareActivity(manifest);
  testHooks.addShareActivity(manifest);
  const activities = manifest.manifest.application[0].activity;
  const receivers = activities.filter((item) =>
    item.$["android:name"] === "com.waterviewbakehouse.breadlab.ShareReceiverActivity"
  );
  assert.equal(receivers.length, 1);
  assert.equal(receivers[0].$["android:exported"], "true");
  assert.equal(receivers[0].$["android:noHistory"], "true");
  assert.equal(receivers[0].$["android:excludeFromRecents"], "true");
  assert.equal(receivers[0].$["android:theme"], "@style/Theme.BreadLab.TransparentShare");
  assert.deepEqual(receivers[0]["intent-filter"], [{
    action: [{ $: { "android:name": "android.intent.action.SEND" } }],
    category: [{ $: { "android:name": "android.intent.category.DEFAULT" } }],
    data: [{ $: { "android:mimeType": "text/plain" } }],
  }]);
});

test("adds one transparent share theme", () => {
  const styles = { resources: { style: [] } };
  testHooks.addShareTheme(styles);
  testHooks.addShareTheme(styles);
  assert.equal(styles.resources.style.length, 1);
  assert.equal(styles.resources.style[0].$.parent, "Theme.AppCompat.DayNight.NoActionBar");
});

test("registers native package once and retains optimized and app ProGuard rules", () => {
  const original = "PackageList(this).packages.apply {\n}";
  const registered = testHooks.addSharePackage(testHooks.addSharePackage(original));
  assert.equal(registered.match(/add\(StagedShareBridgePackage\(\)\)/g).length, 1);
  const gradle = 'proguardFiles getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro"';
  const optimized = testHooks.useOptimizedProguard(testHooks.useOptimizedProguard(gradle));
  assert.match(optimized, /getDefaultProguardFile\("proguard-android-optimize.txt"\), "proguard-rules.pro"/);
  assert.equal(optimized.match(/proguard-android-optimize.txt/g).length, 1);
});
