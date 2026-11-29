package com.waterviewbakehouse.breadlab

import androidx.annotation.Keep
import org.json.JSONArray
import org.json.JSONObject

@Keep
data class ShareReceiverData(
  val action: String?,
  val mimeType: String?,
  val extraText: String?,
  val extraSubject: String?,
  val clipText: String?,
  val clipUris: List<String> = emptyList(),
  val callingPackage: String? = null
) {
  fun toDiagnosticJson(): String {
    val json = JSONObject()
    json.put("action", action ?: JSONObject.NULL)
    json.put("mimeType", mimeType ?: JSONObject.NULL)
    json.put("extraText", extraText ?: JSONObject.NULL)
    json.put("extraSubject", extraSubject ?: JSONObject.NULL)
    json.put("clipText", clipText ?: JSONObject.NULL)

    val urisArr = JSONArray()
    clipUris.forEach { urisArr.put(it) }
    json.put("clipUris", urisArr)

    json.put("callingPackage", callingPackage ?: JSONObject.NULL)
    return json.toString()
  }
}
