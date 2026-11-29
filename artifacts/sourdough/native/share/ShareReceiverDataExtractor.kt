package com.waterviewbakehouse.breadlab

import android.content.Intent

object ShareReceiverDataExtractor {
  fun extract(intent: Intent?, callingPackage: String? = null): ShareReceiverData {
    if (intent == null) {
      return ShareReceiverData(
        action = null,
        mimeType = null,
        extraText = null,
        extraSubject = null,
        clipText = null,
        clipUris = emptyList(),
        callingPackage = callingPackage
      )
    }

    val action = intent.action
    val mimeType = intent.type

    val extraText = if (action == Intent.ACTION_SEND) {
      intent.getStringExtra(Intent.EXTRA_TEXT)
        ?: intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
    } else null

    val extraSubject = if (action == Intent.ACTION_SEND) {
      intent.getStringExtra(Intent.EXTRA_SUBJECT)
        ?: intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.toString()
    } else null

    var clipText: String? = null
    val clipUris = mutableListOf<String>()

    val clipData = intent.clipData
    if (clipData != null) {
      for (i in 0 until clipData.itemCount) {
        val item = clipData.getItemAt(i) ?: continue
        if (clipText == null && item.text != null) {
          clipText = item.text.toString()
        }
        item.uri?.toString()?.let { uriStr ->
          clipUris.add(uriStr)
        }
      }
    }

    intent.data?.toString()?.let { dataUri ->
      if (!clipUris.contains(dataUri)) {
        clipUris.add(dataUri)
      }
    }

    return ShareReceiverData(
      action = action,
      mimeType = mimeType,
      extraText = extraText,
      extraSubject = extraSubject,
      clipText = clipText,
      clipUris = clipUris,
      callingPackage = callingPackage
    )
  }
}
