package com.waterviewbakehouse.breadlab

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import org.json.JSONArray

class StagedShareBridgeModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "StagedShareBridgeModule"

  @ReactMethod
  fun peekStagedShares(owner: String, promise: Promise) {
    try {
      require(owner.isNotBlank()) { "A workspace owner is required to inspect staged shares" }
      val stagedJson = synchronized(STAGING_LOCK) {
        val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val items = JSONArray(prefs.getString(KEY_STAGED_SHARES, "[]") ?: "[]")
        for (index in 0 until items.length()) {
          val claimedOwner = items.getJSONObject(index).optString("claimedOwner")
          if (claimedOwner.isNotEmpty() && claimedOwner != owner) {
            throw IllegalStateException("Staged share belongs to another workspace")
          }
        }
        var changed = false
        for (index in 0 until items.length()) {
          val item = items.getJSONObject(index)
          if (item.optString("claimedOwner").isEmpty()) {
            item.put("claimedOwner", owner)
            changed = true
          }
        }
        val raw = items.toString()
        if (changed && !prefs.edit().putString(KEY_STAGED_SHARES, raw).commit()) {
          throw IllegalStateException("Staged share owner claim was not persisted")
        }
        raw
      }
      promise.resolve(stagedJson)
    } catch (e: Exception) {
      promise.reject("STAGED_SHARE_READ_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun acknowledgeStagedShares(ids: ReadableArray, owner: String, promise: Promise) {
    try {
      require(owner.isNotBlank()) { "A workspace owner is required to acknowledge staged shares" }
      val acknowledged = (0 until ids.size()).map { index ->
        ids.getString(index)?.takeIf { it.isNotBlank() }
          ?: throw IllegalArgumentException("A staged share ID is missing")
      }.toSet()
      synchronized(STAGING_LOCK) {
        val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val current = JSONArray(prefs.getString(KEY_STAGED_SHARES, "[]") ?: "[]")
        val remaining = JSONArray()
        for (index in 0 until current.length()) {
          val item = current.getJSONObject(index)
          val id = item.getString("id")
          if (id in acknowledged && item.optString("claimedOwner") != owner) {
            throw IllegalStateException("Staged share acknowledgement owner mismatch")
          }
          if (id !in acknowledged) remaining.put(item)
        }
        if (!prefs.edit().putString(KEY_STAGED_SHARES, remaining.toString()).commit()) {
          throw IllegalStateException("Staged share acknowledgement was not persisted")
        }
      }
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("STAGED_SHARE_ACK_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun getAndClearNativeDiagLogs(promise: Promise) {
    try {
      val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val diagJson = prefs.getString(KEY_NATIVE_DIAG_LOGS, "[]") ?: "[]"
      prefs.edit().remove(KEY_NATIVE_DIAG_LOGS).apply()
      promise.resolve(diagJson)
    } catch (e: Exception) {
      promise.reject("NATIVE_DIAG_READ_ERROR", e.message, e)
    }
  }

  companion object {
    internal val STAGING_LOCK = Any()
    private const val PREFS_NAME = "bread_lab_native_staging"
    private const val KEY_STAGED_SHARES = "staged_shares_v1"
    private const val KEY_NATIVE_DIAG_LOGS = "native_diag_logs_v1"
  }
}
