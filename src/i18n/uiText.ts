// SPDX-FileCopyrightText: 2026 Whitewind0987
// SPDX-FileCopyrightText: 2026 wjhhuizi (LemonGo)
// SPDX-License-Identifier: GPL-3.0-only

export type LanguageCode = "zh-CN" | "en-US";

export const defaultLanguage: LanguageCode = "zh-CN";

export const languageOptions: Array<{
  code: LanguageCode;
  label: string;
}> = [
  { code: "zh-CN", label: "中文" },
  { code: "en-US", label: "English" },
];

export const uiText = {
  "zh-CN": {
    app: {
      navigationAria: "应用导航",
      contentAria: "工作区内容",
      mainSectionsAria: "主要区域",
      placeholderActionsAria: "占位操作",
    },
    brand: {
      eyebrow: "光遇工具",
      name: "SkyMusicPlay Lite",
    },
    navigation: {
      Library: "曲库",
      Recording: "录制",
      Playback: "预览",
      Logs: "日志",
      Settings: "设置",
    },
    sidebar: {
      builtIn: "系统自带",
      collapseCreatedPlaylists: "收起创建的歌单",
      createPlaylist: "新建歌单",
      createdPlaylists: "创建的歌单",
      expandCreatedPlaylists: "展开创建的歌单",
      liked: "我喜欢",
      localImports: "本地导入",
      converted: "已转换",
      mySection: "我的",
      noCreatedPlaylists: "暂无歌单",
      preview: "预览",
      recording: "录制",
      toolsSection: "工具",
    },
    sections: {
      Library: {
        title: "曲库",
        status: "本次运行的曲谱",
      },
      Recording: {
        title: "演奏录制",
        status: "录制手动演奏",
      },
      Playback: {
        title: "预览",
        status: "键盘预览",
      },
      Logs: {
        title: "运行日志",
        status: "内存中的消息",
      },
      Settings: {
        title: "设置",
        status: "占位功能",
      },
    },
    actions: {
      disableAlwaysOnTop: "取消置顶",
      enableAlwaysOnTop: "始终置顶",
      logs: "日志",
      openReleasePage: "打开发布页面",
      settings: "设置",
      updateAvailable: "发现新版本",
      updateBadge: "NEW",
      userManual: "使用手册",
    },
    updateDialog: {
      titleFallback: "SkyMusicPlay Lite 更新",
      latestVersion: "最新版本",
      updateKind: "更新类型",
      updateKindLabels: {
        alpha: "Alpha 测试版",
        recommended: "推荐更新",
      },
      notesTitle: "更新说明",
      download: "前往下载",
      later: "稍后",
      ignore: "忽略此版本",
      close: "关闭更新提示",
    },
    closeConfirm: {
      title: "关闭 SkyMusicPlay Lite？",
      description: "关闭后当前播放会停止，未保存的操作可能会丢失。",
      doNotAskAgain: "不再提示",
      closeFailed: "关闭应用失败，请重试。",
      cancel: "取消",
      confirm: "关闭",
    },
    dragImport: {
      title: "拖放曲谱到这里",
      description: "松开鼠标即可导入本地曲谱，支持 .json / .txt / .skysheet。",
      disabledDescription: "播放中不能导入曲谱，请先停止播放。",
    },
    workspace: {
      aria: "工作区概览",
      scoreTitle: "曲谱",
      parsedNotes: "已解析音符",
      scoreDescription: "在曲谱页面导入曲谱文件，然后选择要预览的曲谱。",
      playbackTitle: "预览",
      previewRunning: "预览播放中",
      previewIdle: "预览空闲",
      playbackDescription: "在预览页面查看琴键高亮。",
      logsTitle: "日志",
      logEntries: "条日志",
      logsDescription: "在日志页面查看运行消息。",
    },
    home: {
      aria: "首页曲谱列表",
      emptyEyebrow: "曲谱列表",
      emptyTitle: "还没有导入曲谱",
      emptyDescription: "从曲谱页面导入 JSON、TXT 或 SkySheet 曲谱文件后，它们会出现在这里。",
      goToScore: "去导入曲谱",
      listEyebrow: "本次运行",
      listTitle: "已导入曲谱",
      importMore: "继续导入",
      bpm: "BPM",
      notes: "音符",
      selected: "当前选中",
      select: "点击选择",
    },
    library: {
      aria: "曲库页面",
      importEyebrow: "本地曲谱",
      importTitle: "导入曲谱",
      importPickerFailed: "无法打开曲谱文件选择窗口，请重试。",
      importDisabledDescription: "播放中不能导入曲谱，请先停止播放。",
      importDescription:
        "导入一个或多个 SkyStudio-style JSON / TXT 或 SkySheet（.skysheet）曲谱文件。",
      importLabel: "导入 .json / .txt / .skysheet",
      searchPlaceholder: "搜索曲谱",
      headerSearchOpen: "搜索曲谱",
      headerSearchClose: "收起搜索",
      sorting: {
        label: "排序",
        editOrder: "编辑排序",
        done: "完成",
        modes: {
          custom: "自定义排序", "name-asc": "名称 A–Z", "name-desc": "名称 Z–A",
          "added-desc": "最近添加", "added-asc": "最早添加",
          "duration-asc": "时长最短", "duration-desc": "时长最长",
          "play-count-desc": "播放次数最多", "play-count-asc": "播放次数最少",
        },
        noAddedTime: "此分类没有可用的添加时间，不支持按添加时间排序。",
        likedTime: "添加时间按收藏时间计算。",
        searchDisabled: "搜索期间不能调整顺序，请清空搜索后重试。",
        customHint: "拖动行内手柄调整顺序，也可使用行菜单中的上移、下移。",
        pageHint: "内置曲谱仅支持在当前页内手动调整顺序。",
        handle: "拖动调整顺序；键盘操作请使用行菜单",
        moveUp: "上移", moveDown: "下移",
        moved: "已将 {name} 移至第 {position} 项",
      },
      locateCurrentScore: "定位当前曲谱",
      locateCurrentScoreUnavailable: "当前没有选中的曲谱",
      categoriesTitle: "分类",
      categoryBuiltIn: "系统自带",
      categoryLocalImports: "本地导入",
      categoryConverted: "已转换",
      categoryPlaylists: "收藏歌单",
      categoryLiked: "我喜欢",
      categoryEmptyStates: {
        converted: {
          title: "暂无已转换曲谱",
          description: "使用 V1 转 V2 功能生成的曲谱将显示在这里。",
        },
        "built-in": {
          title: "还没有内置曲谱",
          description: "内置曲谱资源尚未添加。",
        },
        "local-imports": {
          title: "本地导入",
          description: "使用导入按钮添加本地曲谱。",
        },
        playlists: {
          title: "收藏歌单",
          description: "创建歌单并管理其中的本地曲谱。",
        },
        liked: {
          title: "我喜欢",
          description: "这里显示已喜欢的本地曲谱。",
        },
      },
      tableTitle: "本地导入",
      emptyEyebrow: "暂无曲谱",
      emptyTitle: "还没有导入曲谱",
      emptyDescription: "使用上方导入按钮选择 JSON、TXT 或 SkySheet 曲谱文件。",
      likedEmptyTitle: "还没有喜欢的曲谱",
      likedEmptyDescription: "点击曲谱右侧的红心可以收藏到我喜欢。",
      playlistEmptyTitle: "歌单为空",
      playlistEmptyDescription: "点击曲谱的收藏按钮，把曲谱添加到这个歌单。",
      noPlaylistsTitle: "还没有歌单",
      noPlaylistsDescription: "使用侧栏创建歌单按钮，新建一个歌单。",
      noSearchResultsTitle: "没有找到匹配的曲谱",
      noSearchResultsDescription: "换个关键词试试。",
      placeholderEyebrow: "占位分类",
      columns: {
        index: "#",
        title: "标题",
        source: "来源",
        liked: "喜欢",
        playCount: "播放次数",
        duration: "时长",
      },
      scoreInfo: {
        title: "曲谱信息",
        loading: "正在读取曲谱信息...",
        unknown: "未知",
        versionUnknown: "版本未知",
        fields: {
          name: "名称",
          author: "作者",
          arranger: "编配者",
          format: "原始来源格式/版本",
          currentFormat: "当前曲谱格式",
          bpm: "BPM",
          duration: "原始时长",
          notes: "音符数",
          longNotes: "长音数",
          playCount: "完整播放次数",
        },
        formats: {
          skystudio: "SkyStudio",
          "scores-v2": "scores-v2",
          encrypted: "加密谱",
          skysheet: "SkySheet",
        },
      },
      builtInSource: "内置曲谱",
      localImport: "本地导入",
      likeAction: "喜欢",
      multiSelectAddToLiked: "加入我喜欢",
      unlikeAction: "取消喜欢",
      likedLabel: "我喜欢",
      playThisScoreAction: "播放此曲",
      playNextAction: "下一首播放",
      addToQueueAction: "加入队列",
      addToPlaylist: "加入歌单",
      addToPlaylistDialogTitle: "收藏到歌单",
      createPlaylistAndAdd: "新建歌单",
      createPlaylistDialogTitle: "创建歌单",
      defaultPlaylistName: "新歌单",
      playlistTitlePlaceholder: "输入歌单标题",
      createPlaylistConfirm: "创建",
      playlistSongCount: "首",
      playlistSongCountMeta: "{count} 首曲谱",
      playlistsTitle: "歌单",
      createPlaylist: "新建歌单",
      playAll: "播放全部",
      renamePlaylist: "重命名",
      playlistMore: "更多",
      renamePlaylistPrompt: "输入新的歌单名称",
      renamePlaylistDialogTitle: "重命名歌单",
      renamePlaylistConfirm: "保存",
      renamePlaylistNameLabel: "歌单名称",
      deletePlaylist: "删除歌单",
      cancelDelete: "取消",
      confirmDelete: "删除",
      noPlaylists: "还没有歌单。",
      closeDialog: "关闭",
      closeMenu: "关闭菜单",
      moreActions: "更多操作",
      multiSelectMode: "多选",
      multiSelectExit: "退出多选",
      multiSelectSelectedCount: "已选 {count} 首",
      multiSelectSelectAll: "全选本页",
      multiSelectClear: "清空选择",
      multiSelectDeleteSelected: "删除所选",
      multiSelectDeleteTitle: "删除曲谱",
      multiSelectCancel: "取消",
      multiSelectDeleteConfirm: "确定删除所选的 {count} 首曲谱吗？此操作不可撤销。",
      multiSelectAddToPlaylist: "加入歌单",
      multiSelectRemoveFromPlaylist: "从歌单移除",
      deleteLocalSong: "删除",
      deleteFromLocalImports: "从本地导入删除",
      moveToConverted: "移至已转换",
      moveSelectedToConverted: "移至已转换（{count} 首）",
      moveSelectedKeepV1: "{count} 首 V1 曲谱将留在本地导入",
      moveToLocalImports: "移至本地导入",
      exportLocalScore: "导出曲谱",
      exportingLocalScore: "正在导出…",
      upgradeToV2: {
        menuAction: "升级为 V2（保留原曲谱）",
        title: "升级为 V2",
        description:
          "将根据相邻音组的时间间隔生成一份新的 V2 长音曲谱。V1 不包含松键时间，生成结果仅为自动建议，原 V1 曲谱不会被修改。",
        generatedNames: {
          conservative: "{songName}（V2 保守版）",
          balanced: "{songName}（V2 均衡版）",
          connected: "{songName}（V2 连贯版）",
          custom:
            "{songName}（V2 自定义 {minimumSustainGapMs}-{releaseLeadMs}-{restGapThresholdMs}-{maxDurationMs}-{finalGroupDurationMs}）",
        },
        newNameLabel: "新曲谱名称",
        sustainStyleLabel: "延音风格",
        sustainStyles: {
          conservative: {
            label: "保守",
            description:
              "只延长明显较长的音，适合希望减少长音数量的情况。",
          },
          balanced: {
            label: "均衡",
            description:
              "在长音数量和连贯性之间取中；密集旋律中可能仍有断续。",
          },
          connected: {
            label: "连贯",
            description:
              "允许更多短间隔生成长音，让旋律衔接更连续，推荐用于长音乐器。",
          },
          custom: {
            label: "自定义",
            description: "手动调整五项延音参数。",
          },
        },
        activeValuesSummary:
          "短于 {minimumSeconds} 秒的间隔保持普通点按；结合全曲及附近节奏估计延音，以 {restSeconds} 秒作为休止判断参考。延音结束与下一组音之间至少留出 {releaseLeadMs} 毫秒；单个音不超过 {maximumSeconds} 秒。",
        activeValuesFallback: "请检查下方的自定义参数。",
        currentStyleEstimate: "当前风格预计添加 {count} 个长音。",
        profileEstimateFallback:
          "修正自定义参数后可查看预计生成的长音数量。",
        customSettingsLabel: "自定义参数",
        minimumSustainGapLabel: "最小延音间隔",
        minimumSustainGapHelp:
          "相邻音组间隔短于此值时，保持普通点按，避免快速段落粘连。",
        releaseLeadLabel: "提前松开",
        releaseLeadHelp:
          "在下一组音开始前至少留出这段松键时间；延音也可能更早结束。",
        restGapThresholdLabel: "休止间隔参考值",
        restGapThresholdHelp:
          "结合全曲及附近节奏判断延音与休止；超过此参考值仍可能生成延音，疑似休止前会更早松开。",
        maximumDurationLabel: "单个音符最大时长",
        maximumDurationHelp: "单个音符的时长不超过 {seconds} 秒。",
        maximumDurationHelpFallback:
          "此值决定单个音的最长持续时间。",
        finalGroupDurationLabel: "最后一组音符时长",
        finalGroupDurationHelp:
          "曲谱最后一组音默认持续约 {seconds} 秒。",
        finalGroupDurationHelpFallback:
          "此值决定曲谱最后一组音的默认持续时间。",
        millisecondsUnit: "毫秒",
        restoreRecommended: "恢复推荐设置",
        cancel: "取消",
        confirm: "创建 V2 曲谱",
        creating: "正在创建…",
        validation: {
          emptyName: "请输入新曲谱名称。",
          invalidMinimumSustainGap:
            "最小延音间隔必须是 25 到 60000 毫秒之间的数字。",
          invalidReleaseLead:
            "提前松开必须是 1 到 500 毫秒之间的数字。",
          invalidRestGapThreshold:
            "休止间隔必须是 25 到 60000 毫秒之间的数字。",
          invalidMaximumDuration:
            "单个音符最大时长必须是 25 到 60000 毫秒之间的数字。",
          invalidFinalDuration:
            "最后一组音符时长必须是 25 到 60000 毫秒之间的数字。",
          minimumGapExceedsRestThreshold:
            "最小延音间隔不能大于休止间隔。",
          minimumGapTooShortForReleaseLead:
            "最小延音间隔必须至少比提前松开长 25 毫秒。",
          finalDurationExceedsMaximum:
            "最后一组音符时长不能超过单个音符最大时长。",
        },
      },
      removeFromLiked: "从我喜欢移除",
      removeFromPlaylist: "从歌单移除",
      deleteLocalSongConfirm:
        "确定要删除《{songName}》吗？这会从本地曲库、我喜欢和所有歌单中移除。",
      deletePlaylistConfirm:
        "确定要删除歌单《{playlistName}》吗？曲谱本身不会被删除。",
      selected: "已选",
      playbackIndicators: {
        playing: "播放中",
        paused: "已暂停",
        manual: "逐音演奏中",
        releasing: "等待琴键释放",
      },
      loadingScore: "加载中...",
      paginationAria: "内置曲谱分页",
      paginationPrevious: "上一页",
      paginationNext: "下一页",
      paginationPagePrefix: "第",
      paginationPageSuffix: "页",
      paginationJumpAria: "跳转到指定内置曲谱页",
      paginationPageOutOfRange: "页码超出范围，请输入 1–{pageCount} 页。",
      paginationShowing: "显示 {start}-{end} / {total}",
      paginationSearchResults: "搜索结果：{total} 首",
      playAction: "播放",
    },
    score: {
      panelTitle: "曲谱导入区",
      panelDescription: "导入 SkyStudio-style JSON / TXT 或 SkySheet（.skysheet）曲谱文件作为预览来源。",
      importLabel: "导入一个或多个 .json / .txt / .skysheet 曲谱文件",
      importedScoresAria: "已导入曲谱文件",
      importedScoresTitle: "已导入曲谱",
      emptyState: "导入曲谱文件开始。",
      selectedStatus: "当前选中",
      selectStatus: "点击选择",
      bpm: "BPM",
      notes: "音符",
      unsupportedFile: "只支持 .json、.txt 和 .skysheet 曲谱文件。",
      importErrors: {
        emptyFile: "曲谱文件是空的。",
        encryptedSongNotesDecryptFailed:
          "加密曲谱解密失败，请确认文件是否完整。",
        decryptedSongNotesInvalid:
          "加密曲谱内容无效，解密后没有找到有效音符。",
        invalidJson: "曲谱文件不是有效的 JSON。详细信息：{jsonError}",
        topLevelNotArray: "曲谱文件最外层必须是曲谱数组。",
        emptySongArray: "曲谱文件里没有任何曲谱。",
        songNotObject: "第 {songIndex} 首曲谱必须是一个对象。",
        songFieldInvalid: "第 {songIndex} 首曲谱的 {fieldName} 字段类型不正确。",
        songNotesInvalid: "曲谱“{songName}”必须包含 songNotes 数组。",
        noteNotObject: "曲谱“{songName}”里的第 {noteIndex} 个音符必须是一个对象。",
        noteTimeInvalid: "曲谱“{songName}”里的第 {noteIndex} 个音符必须包含数字 time。",
        relativeTimeInvalid:
          "曲谱“{songName}”里的相对时间无效。第一个音符必须为 0，后续时间不能为负数。",
        noteKeyInvalid: "曲谱“{songName}”里的第 {noteIndex} 个音符必须包含文本 key。",
        formatVersionInvalid:
          "第 {songIndex} 首曲谱的 formatVersion 无效。仅支持数字 1 或 2。",
        noteDurationInvalid:
          "曲谱“{songName}”里的第 {noteIndex} 个音符 duration 无效。必须是 0 到 60000 之间的正数毫秒。",
        skysheetSongTypeUnsupported:
          "SkySheet 曲谱数组中第 {songIndex} 项的类型“{songType}”暂不支持，仅支持 composed 与 recorded。",
        skysheetAppUnsupported:
          "SkySheet 曲谱“{songName}”来自“{appName}”，当前仅支持 Sky 曲谱。",
        skysheetVersionUnsupported:
          "SkySheet {songType} 曲谱“{songName}”的版本 v{version} 高于当前支持的 v{latestVersion}。",
        skysheetFieldInvalid:
          "SkySheet 曲谱“{songName}”的 {fieldName} 字段格式无效。",
        skysheetColumnTempoInvalid:
          "SkySheet 曲谱“{songName}”第 {columnIndex} 列的节拍倍率无效（仅支持 0–3）。",
        skysheetTrackInvalid:
          "SkySheet 曲谱“{songName}”的第 {trackIndex} 个轨道格式无效。",
        skysheetNoteInvalid:
          "SkySheet 曲谱“{songName}”第 {trackIndex} 个轨道中的第 {noteIndex} 个音符格式无效。",
        skysheetLayerInvalid:
          "SkySheet 曲谱“{songName}”第 {columnIndex} 列第 {noteIndex} 个音符的层信息无效。",
        skysheetNoteUnmappable:
          "SkySheet 曲谱“{songName}”第 {trackIndex} 个轨道第 {noteIndex} 个音符的音高 {pitch} 无法无损映射到 15 键。",
        skysheetInstrumentUnsupported:
          "旧版 SkySheet 曲谱“{songName}”的乐器“{instrumentName}”无法在当前 15 键模式下无损映射。",
        skysheetNoteDurationUnsupported:
          "SkySheet 曲谱“{songName}”中的音符时长 {durationMs} ms 超过 60000 ms 上限，无法无损导入。",
        scoreFileTooLarge:
          "曲谱文件过大，最大支持 {maxMiB} MB。",
        skysheetTooManyTracks:
          "SkySheet 曲谱的轨道数超过上限（最多 {maxTracks} 条）。",
        skysheetTooManyNotes:
          "SkySheet 曲谱的音符总数超过上限（最多 {maxNotes} 个）。",
        skysheetTooManyColumns:
          "SkySheet 曲谱的列数超过上限（最多 {maxColumns} 列）。",
        skysheetBpmOutOfRange:
          "SkySheet 曲谱的 BPM {bpm} 超出允许范围（{minBpm}–{maxBpm}）。",
        skysheetTimeOutOfRange:
          "SkySheet 曲谱的时间 {timeMs} ms 超出允许范围（0–{maxTimeMs} ms）。",
      },
    },
    playbackScorePreview: {
      keyboard: "实时按键",
      keyboardAria: "当前实时按键状态",
      timeline: "曲谱流",
      timelineAria: "当前播放曲谱流",
      emptyTimeline: "播放曲谱后，曲谱会在这里实时显示",
      loadingTimeline: "正在加载曲谱…",
      unavailableTimeline: "暂时无法显示此曲谱",
    },
    scoreRecording: {
      panelTitle: "录制控制",
      description: "开始后切换到光遇演奏，返回软件后停止并保存。",
      visualization: {
        keyboard: "实时按键",
        keyboardAria: "十五键演奏状态",
        timeline: "曲谱流",
        timelineAria: "实时录制曲谱",
        emptyTimeline: "开始录制后，曲谱会在这里实时出现",
      },
      guide: {
        title: "如何录制",
        steps: [
          {
            title: "开始录制",
            description: "确认光遇正在运行，然后点击开始录制。",
          },
          {
            title: "切到光遇演奏",
            description: "在光遇前台使用当前键位演奏。",
          },
          {
            title: "停止并保存",
            description: "回到 Lite 停止录制，输入名称后保存到本地曲谱。",
          },
        ],
      },
      idle: "准备录制",
      start: "开始录制",
      starting: "正在开始...",
      recording: "录制中",
      stop: "停止录制",
      stopping: "正在停止...",
      cancel: "取消",
      cancelling: "正在取消...",
      recordedNotes: "已录制音符：{count}",
      completed: "录制完成",
      completedInMemory: "此录制尚未保存。你可以命名保存，或再次录制。",
      scoreNameLabel: "曲谱名称",
      scoreNamePlaceholder: "输入曲谱名称",
      saveRecording: "保存录制",
      saving: "正在保存...",
      recordAgain: "再次录制",
      emptyName: "请输入曲谱名称后再保存。",
      saveInvalidRecording: "录制结果无效，无法保存。",
      saveSucceeded: "已将“{name}”保存到本地曲谱。",
      saveFailed: "保存录制失败，录制结果仍保留，可重试。",
      skyNotDetected: "未检测到光遇。请启动光遇后重试。",
      duplicateMapping: "存在重复键位，请先在设置中调整后再录制。",
      startFailed: "无法开始录制，请检查光遇窗口和键位设置后重试。",
      stopFailed: "停止录制失败，请重试；当前录制仍保持活动状态。",
      cancelFailed: "取消录制失败，请重试；当前录制仍保持活动状态。",
      stopWarning: "录制已停止，但清理过程出现警告，录制结果可能不完整。",
      stopWarningNoValidNotes:
        "录制已停止，但清理过程出现警告，并且没有录制到有效音符。",
      cancelWarning: "录制已取消，但清理过程出现警告。",
      autoCancelWarning:
        "光遇窗口已变化，录制已自动取消，但清理过程出现警告。",
      startCleanupWarning:
        "录制未能正常开始，已结束本次录制，但清理过程出现警告。",
      lifecycleSetupFailed:
        "录制已开始，但窗口状态监听设置失败。请停止或取消本次录制。",
      autoCancelFailed:
        "光遇窗口已变化，但自动取消失败。请返回软件并再次取消。",
      noValidNotes: "没有录制到有效音符。",
      targetChanged: "光遇窗口已关闭或变化，本次录制已自动取消。",
      startedLog: "演奏录制已开始。",
      stoppedLog: "演奏录制已停止。",
      cancelledLog: "演奏录制已取消。",
      autoCancelledLog: "光遇窗口关闭或变化，演奏录制已自动取消。",
    },
    bottomPlayer: {
      aria: "底部播放栏",
      currentScore: "当前曲谱",
      noScore: "未选择曲谱",
      bpm: "BPM",
      notes: "音符",
      state: "状态",
      output: "输出",
      states: {
        idle: "空闲",
        playing: "播放中",
        paused: "已暂停",
        finished: "已完成",
      },
      manualStates: {
        idle: "空闲",
        starting: "逐音启动中",
        active: "逐音演奏中",
        tail: "等待琴键释放",
        finished: "逐音演奏完成",
        error: "逐音演奏出错",
      },
      outputModes: {
        preview: "预览",
        experimentalForeground: "前台播放",
        experimentalTargetWindow: "后台播放",
      },
      realInputWarning: "将发送真实输入",
      enablePreviewAudio: "开启音频试听",
      disablePreviewAudio: "关闭音频试听",
      previewInstrument: "试听乐器",
      previewVolume: "试听音量",
      previewInstruments: { piano: "钢琴", guitar: "吉他" },
      v2Score: "V2 曲谱",
      loadingScore: "加载曲谱中...",
      expandVisualization: "展开演奏可视化",
      collapseVisualization: "收起演奏可视化",
      controlsAria: "底部播放控制",
      play: "播放",
      pause: "暂停",
      resume: "继续",
      stop: "停止",
      manualStep: "逐音播放",
      manualStepTooltip: "逐音播放：点击按操作速度逐音，按住按曲谱倍速连续播放",
      next: "下一首",
      progress: "进度",
      queue: "队列",
      queuePanelTitle: "播放队列",
      queueEmpty: "队列为空。",
      queueClear: "清空",
      queueCurrent: "当前",
      queueRemove: "移除",
      queueMissingSong: "不可用曲目",
      queueMissingSongDescription: "这首曲目已不在当前曲库中。",
      optionsAria: "播放选项",
      mode: "模式",
      delay: "间隔",
      speed: "倍速",
      playbackModes: {
        sequence: "顺序",
        "repeat-one": "单曲循环",
        "repeat-all": "列表循环",
      },
      repeat: "循环",
      repeatAria: {
        sequence: "循环已关闭，点击切换为列表循环",
        "repeat-one": "当前为单曲循环，点击关闭循环",
        "repeat-all": "当前为列表循环，点击切换为单曲循环",
      },
      shuffle: "随机播放",
      shuffleDisabled: "随机播放已关闭，点击开启",
      shuffleEnabled: "随机播放已开启，点击关闭",
    },
    playerScoreVisualization: {
      aria: "演奏可视化",
      close: "收起演奏可视化",
      loading: "正在加载曲谱…",
      unavailable: "暂时无法显示此曲谱",
      keyboard: "十五键键盘",
      keyboardAria: "当前十五键演奏状态",
      score: "曲谱",
      scoreAria: "当前播放曲谱页",
      emptyScore: "此曲谱没有可显示的音符",
    },
    logs: {
      alwaysOnTopChangeFailed: "切换窗口置顶失败：{error}",
      panelTitle: "日志区",
      panelDescription: "运行消息会显示在这里。",
      emptyState: "还没有日志。",
      groups: {
        experimentalInput: "实验性输入",
        imports: "导入",
        playback: "播放",
        system: "系统",
      },
      appReady: "应用布局已准备好。",
      importedScores: "已从 {fileName} 导入 {count} 首曲谱。",
      importedScoresFromFiles: "已从 {fileCount} 个文件导入 {count} 首曲谱。",
      localScoreExported: "已导出“{fileName}”，可以直接发送给其他人。",
      localScoreExportFailed: "导出曲谱“{songName}”失败：{error}",
      exportedScoreFolderOpenFailed:
        "曲谱已导出，但无法打开导出目录。文件位置：{path}；错误：{error}",
      importFailed: "导入 {fileName} 失败：{error}",
      noSelectedScore: "请先导入并选择一首曲谱。",
      previewStopped: "预览已停止。",
      previewPaused: "预览已暂停。",
      previewResumed: "预览已继续。",
      previewStarted: "预览已开始。",
      previewStartedFromSong: "已开始预览导入曲谱：{songName}。",
      previewStartedWithOptions:
        "已开始预览导入曲谱：{songName}。倍速：{speed}x；音符间隔调整：{delayMs} ms。",
      playingPreviewKey: "正在预览琴键：{key}",
      playbackError: "播放预览出错：{error}",
      builtInScoreLoadFailed: "内置曲谱加载失败：{songName}",
      previewFinished: "预览已完成。",
      repeatOneTriggered: "单曲循环：重新播放 {songName}。",
      repeatAllTriggered: "列表循环：播放下一首 {songName}。",
      queueItemAdded: "已加入队列：{songName}。",
      queuePlayNextAdded: "已设为下一首播放：{songName}。",
      queueItemRemoved: "已从队列移除：{songName}。",
      queueCleared: "队列已清空。",
      queueNextTriggered: "队列播放：{songName}。",
      queueUnknownSong: "未知曲目",
      queueItemAlreadyExists: "该曲谱已在播放队列中",
      playlistSongAlreadyExists: "歌单中已存在：{songName}",
      duplicateImportSkipped: "已跳过重复曲谱：{songName}",
      duplicateImportSkippedSummary: "已跳过 {count} 首已存在的曲谱。",
      importBlockedDuringPlayback:
        "播放进行中，已阻止导入曲谱。请先停止播放。",
      scoreUpgradePlaybackBlocked:
        "播放进行中，无法升级曲谱。请先停止播放。",
      scoreUpgradePlaybackStartBlocked:
        "正在创建 V2 曲谱，暂时无法开始播放。",
      scoreUpgradeMutationBlocked:
        "本地曲谱文件正在整理，暂时无法升级曲谱。请稍后重试。",
      scoreUpgradeAlreadyInProgress:
        "正在创建 V2 曲谱，请勿重复提交。",
      scoreUpgradeSourceLoadFailed: "无法加载用于升级的 V1 曲谱：{songName}",
      scoreUpgradeAlreadyV2: "该曲谱已经是 V2 格式，无法再次升级。",
      scoreUpgradeUnknownFormat: "无法确认该曲谱为 V1 格式，已取消升级。",
      scoreUpgradeEmptyScore: "曲谱没有可转换的有效音符。",
      scoreUpgradeInvalidOptions: "V2 升级参数无效，请检查后重试。",
      scoreUpgradeDuplicate:
        "已存在内容相同的 V2 曲谱：《{songName}》。",
      scoreUpgradeStorageFailed:
        "保存 V2 曲谱失败：{songName}；{error}",
      scoreUpgradeSucceeded: "已创建 V2 曲谱：{songName}",
      scoreUpgradeFailed: "创建 V2 曲谱失败：{error}",
      localScoreDeleteFailed:
        "删除本地曲谱文件失败：{songName}；{error}",
      localScoreLoadFailed:
        "读取本地曲谱文件失败：{songName} ({songId})；{error}",
      localScoreRecoveryFallbackUsed:
        "本地曲谱文件不可用，正在使用迁移保底副本：{songName} ({songId})；{error}",
      localScoreMissingRemoved: "曲谱文件不存在，已从曲库中移除：{songName}",
      missingLocalScoresRemoved:
        "已从曲库中移除 {count} 个文件缺失的本地曲谱。",
      missingLocalScoresScanFailed: "检查本地曲谱文件失败，曲库数据已保留。",
      importedScoreStorageUntrusted:
        "当前本地曲谱目录与已保存目录不一致，已保留全部曲库数据。",
      orphanedLocalScoresRecovered: "已从本地曲谱文件恢复 {count} 首曲谱。",
      importedScoreReconcileSucceeded:
        "已整理本地曲谱文件：新增 {createdCount} 个，重命名 {renamedCount} 个。",
      importedScoreReconcileFailed:
        "整理本地曲谱文件失败：{songName} ({songId})；{error}",
      importedScoreReconcileFailedSummary:
        "{count} 首本地曲谱文件整理失败，曲库数据已保留。",
      importedScoreReconcileCommandFailed:
        "整理本地曲谱文件失败，曲库数据已保留：{error}",
      selectedSongNotInCurrentView:
        "当前选中的曲谱已不在当前列表中。",
      manualNextTriggered: "手动切换到下一首：{songName}",
      manualNextUnavailable: "没有可播放的下一首。",
      appDataLoaded: "已恢复本地保存的应用数据。",
      appDataMissing: "未找到本地应用数据，已使用默认设置。",
      appDataInvalid: "本地应用数据无效，已使用默认设置。",
      appDataLoadFailed: "读取本地应用数据失败，已使用默认设置：{error}",
      appDataSaveFailed: "保存本地应用数据失败：{error}",
      experimentalWindowListRefreshed: "已刷新候选窗口：{count} 个。",
      experimentalWindowListFailed: "刷新窗口列表失败：{error}",
      experimentalSkyWindowDetected: "已检测到光遇窗口：{title}",
      experimentalSkyWindowNotFound: "未检测到光遇窗口，可手动选择候选窗口。",
      experimentalSkyWindowFailed: "检测光遇窗口失败：{error}",
      experimentalSkyWindowConnected: "已自动连接光遇窗口。",
      experimentalSkyWindowDisconnected: "光遇已关闭，已清除旧窗口并等待重新连接。",
      experimentalSkyWindowReconnected: "光遇窗口已重新连接；播放不会自动恢复。",
      experimentalInputEnabled: "实验性输入已启用。",
      experimentalInputDisabled: "实验性输入已关闭。",
      experimentalPlaybackStarted:
        "后台播放已开始：{songName} -> {target}。",
      experimentalPlaybackPaused: "实验性播放已暂停。",
      experimentalPlaybackResumed: "实验性播放已继续。",
      experimentalPlaybackStopped: "实验性播放已停止。",
      manualPlaybackStarted: "逐音演奏已开始：{songName}。",
      manualPlaybackStopped: "逐音演奏已停止。",
      manualPlaybackFailed: "逐音演奏失败：{error}",
      experimentalPlaybackStoppedBecauseSkyClosed: "光遇已关闭，目标窗口播放已安全停止。",
      experimentalPlaybackFinished: "实验性播放已完成。",
      scoreHasNoPlayableNotes: "此曲谱没有可播放的音符，已取消本次播放。",
      experimentalPlaybackSentKeys: "实验性播放已发送按键：{keys}",
      experimentalPlaybackGroupedYes: "是",
      experimentalPlaybackGroupedNo: "否",
      experimentalPlaybackTargetInvalid:
        "实验性播放已停止，目标窗口不可用：{error}",
      experimentalPlaybackCommandFailed:
        "后台播放发送失败。请重新选择游戏窗口，或尝试前台播放。",
      experimentalInputModeSelected: "真实播放方式已切换：{mode}",
      experimentalTargetWindowMethodSelected:
        "目标窗口消息投递方式已切换：{method}",
      experimentalTargetWindowProfileSelected:
        "目标窗口兼容配置已切换：{profile}",
      experimentalTargetWindowActivationPreflightStarted:
        "目标窗口激活预处理开始：HWND={targetHwnd}；方式={method}；兼容={profile}",
      experimentalTargetWindowActivationPreflightSucceeded:
        "目标窗口激活预处理完成：HWND={targetHwnd}；方式={method}；兼容={profile}",
      experimentalTargetWindowActivationPreflightFailed:
        "目标窗口激活预处理失败，播放未开始：HWND={targetHwnd}；方式={method}；兼容={profile}；错误={error}",
      experimentalTargetWindowMissing:
        "未选择目标窗口。请先打开光遇，然后前往设置，点击刷新窗口列表并选择光遇窗口。",
      experimentalSavedTargetWindowUnavailable:
        "之前选择的目标窗口已失效。请先打开光遇，然后前往设置，点击刷新窗口列表并重新选择光遇窗口。",
      experimentalSavedTargetWindowUnavailableShort:
        "之前选择的目标窗口已失效。请前往设置，点击刷新窗口列表并重新选择光遇窗口。",
      experimentalInputPreferencesRestored: "已恢复实验性输入设置。",
      experimentalRestoredTargetWindow: "已恢复上次目标窗口：{target}",
      experimentalRestoredTargetWindowMissing:
        "刷新窗口列表后未找到上次目标窗口：{target}",
      experimentalRestoredTargetWindowSendFailed:
        "已保存的游戏窗口无法接收按键，请重新检测或手动选择窗口。",
      globalHotkeyRegisterFailed: "全局快捷键注册失败：{shortcut}",
      shortcutRecordingSuspendFailed:
        "快捷键录制启动失败：无法临时停用已注册的全局快捷键。",
      globalHotkeyUnavailable:
        "快捷键 {shortcut} 可能已被系统或其他软件占用，请换一个按键。",
      globalHotkeyUnsupported:
        "该快捷键暂不支持全局注册，请换一个按键。",
      foregroundPlaybackCountdownStarted:
        "前台播放倒计时已开始。请在倒计时结束前手动切换到游戏窗口；如果游戏以管理员身份运行，本应用也需要以管理员身份运行。",
      foregroundPlaybackCountdownCancelled: "前台播放倒计时已取消。",
      foregroundPlaybackFocusReminder:
        "实验性输入只会发送到当前前台窗口。请在倒计时结束前手动切换到游戏窗口。",
      foregroundPlaybackStarted: "实验性前台播放已开始：{songName}。请保持游戏窗口处于前台。",
      foregroundPlaybackPaused: "实验性前台播放已暂停。",
      foregroundPlaybackResumed: "实验性前台播放已继续。",
      foregroundPlaybackStopped: "实验性前台播放已停止。",
      foregroundPlaybackFinished: "实验性前台播放已完成。",
      foregroundPlaybackKeySendFailed: "实验性前台按键发送失败：{error}",
    },
    settings: {
      aria: "设置占位页",
      systemTitle: "系统设置",
      appInfoTitle: "应用信息",
      logDirectory: "日志目录",
      appVersion: "SkyMusicPlay Lite 版本",
      language: "语言",
      confirmBeforeExit: "退出应用前确认",
      confirmBeforeExitDescription: "关闭应用时显示确认提示",
      theme: "主题",
      systemTheme: "跟随系统",
      accentColor: "强调色",
      uiScale: "界面大小",
      uiScaleOptions: {
        "1": "100% 标准",
        "1.1": "110% 舒适",
        "1.2": "120% 大",
      },
      accentColorHex: "HEX 强调色",
      accentColorPicker: "选择强调色",
      accentColorReset: "恢复默认",
      defaultPage: "默认页面",
      home: "曲库",
      keyMappingCancelHint: "按 Escape 取消",
      keyMappingClickHint: "点击后按键盘",
      keyMappingListening: "等待按键...",
      keyMappingTitle: "键位映射",
      experimentalInputTitle: "真实播放",
      experimentalInputDescription: "将曲谱按键发送到游戏，或仅在软件内预览。",
      experimentalInputWarning:
        "部分游戏或窗口可能不接受后台输入。某些情况下可能需要管理员权限，请遵守游戏规则。",
      experimentalInputRefreshWindows: "刷新窗口列表",
      experimentalInputRefreshing: "正在刷新...",
      experimentalInputDetectSkyWindow: "检测光遇窗口",
      experimentalInputDetecting: "正在检测...",
      experimentalSkyMonitorStatuses: {
        inactive: "自动监听未启用",
        waiting: "正在等待光遇启动",
        connected: "已自动连接：光遇",
        reconnecting: "光遇已关闭，正在等待重新连接",
        "manual-target": "当前使用手动选择的目标窗口",
      },
      experimentalInputEnable: "真实播放",
      experimentalInputOffDescription: "关闭时，只在软件内预览按键。",
      experimentalInputOnDescription: "开启后，将按键发送到游戏窗口。",
      experimentalPlaybackMethod: "播放方式",
      experimentalInputNoWindows: "暂无候选窗口。",
      experimentalCurrentTargetWindowLabel: "当前可用目标窗口",
      experimentalSavedTargetWindowLabel: "已保存目标窗口",
      experimentalSavedTargetWindowMissingHint:
        "未找到已保存窗口，请刷新或重新检测。",
      experimentalInputHwndLabel: "HWND",
      experimentalInputUntitledWindow: "无标题窗口",
      experimentalInputUnknownProcess: "未知进程",
      experimentalInputUnknownClass: "未知类名",
      experimentalPlaybackStatusLabel: "实验性播放",
      experimentalPlaybackIdle: "空闲",
      experimentalPlaybackRunning: "发送中",
      experimentalTargetWindowMode: "后台播放（推荐）",
      experimentalTargetWindowModeDescription:
        "选择光遇窗口后，软件会尝试把按键发送到该窗口。",
      experimentalTargetWindowModeHelp:
        "适合大多数情况。未找到窗口时，请刷新或检测。",
      experimentalTargetWindowMessageMethod: "消息投递方式",
      experimentalTargetWindowMessageMethods: {
        "post-message": "PostMessage（默认推荐）",
        "send-message": "SendMessage（兼容备用）",
      },
      experimentalTargetWindowMessageMethodHint:
        "默认即可。只有目标窗口播放失败、漏音或无响应时，再尝试切换投递方式。",
      experimentalTargetWindowCompatibilityProfile: "兼容配置",
      experimentalTargetWindowCompatibilityProfiles: {
        standard: "标准模式",
        "legacy-vkscan-zero-lparam": "兼容模式 A",
        "legacy-vkscan-scan-lparam": "兼容模式 B",
        "grouped-legacy": "组合按键兼容",
        "legacy-activate-scan-lparam": "后台播放增强（推荐）",
      },
      experimentalTargetWindowCompatibilityHint:
        "如果和弦或多个按键同时弹奏不稳定，可以尝试“组合按键兼容”。",
      experimentalTargetWindowKeyHoldMs: "按键按住时间（ms）",
      experimentalForegroundMode: "前台播放（备用）",
      experimentalForegroundModeDescription:
        "需要把游戏放在前台，使用普通模拟键盘输入。",
      experimentalForegroundModeHelp:
        "播放开始前会倒计时，请在倒计时结束前切换到游戏窗口。",
      experimentalForegroundStatusLabel: "前台播放",
      experimentalForegroundStates: {
        idle: "空闲",
        countdown: "倒计时",
        playing: "播放中",
        paused: "已暂停",
        stopped: "已停止",
        finished: "已完成",
        error: "出错",
      },
      experimentalTargetWindowListHint: "未找到窗口时，请刷新或检测。",
      keyboardShortcutsTitle: "快捷键",
      keyboardShortcutWarning:
        "全局快捷键支持 F1-F24，或至少带 Ctrl、Alt、Shift 之一的组合键；裸普通键仅在应用内生效。",
      keyboardShortcutActions: {
        pauseResume: "暂停 / 继续",
        manualStep: "逐音演奏",
        next: "下一首",
        stop: "停止",
      },
      keyboardShortcutScopes: {
        global: "全局",
        inApp: "仅应用内",
      },
      keyboardShortcutListening: "按下新的快捷键...",
      keyboardShortcutNotSet: "未设置",
      keyboardShortcutClear: "清除",
      keyboardShortcutDuplicate: "该快捷键已被其他操作使用。",
      keyboardShortcutUnchanged: "该快捷键与当前设置相同，未做更改。",
      keyboardShortcutUnsafeGlobal:
        "裸普通键不能用作全局快捷键，否则会干扰正常键盘输入；已自动改为仅应用内。",
      keyboardShortcutGlobalFailed:
        "全局快捷键注册失败，可能已被系统或其他软件占用；已自动改为仅应用内。",
      keyboardShortcutRecordingFailed:
        "无法开始录制快捷键，因为现有全局快捷键未能安全暂停。请重试。",
      keyboardShortcutMappingActive: "请先完成当前键位映射设置。",
      keyboardShortcutResetLabel: "快捷键预设",
      keyboardShortcutReset: "恢复默认快捷键",
      keyboardShortcuts: [
        { key: "Ctrl + Space", label: "暂停 / 继续" },
        { key: "Ctrl + ArrowRight", label: "下一首" },
        { key: "F9", label: "停止" },
      ],
    },
  },
  "en-US": {
    app: {
      navigationAria: "Application navigation",
      contentAria: "Workspace content",
      mainSectionsAria: "Main sections",
      placeholderActionsAria: "Placeholder actions",
    },
    brand: {
      eyebrow: "Sky tools",
      name: "SkyMusicPlay Lite",
    },
    navigation: {
      Library: "Library",
      Recording: "Recording",
      Playback: "Preview",
      Logs: "Logs",
      Settings: "Settings",
    },
    sidebar: {
      builtIn: "Built-in",
      collapseCreatedPlaylists: "Collapse created playlists",
      createPlaylist: "Create playlist",
      createdPlaylists: "Created Playlists",
      expandCreatedPlaylists: "Expand created playlists",
      liked: "Liked",
      localImports: "Local Imports",
      converted: "Converted",
      mySection: "My",
      noCreatedPlaylists: "No playlists yet",
      preview: "Preview",
      recording: "Recording",
      toolsSection: "Tools",
    },
    sections: {
      Library: {
        title: "Library",
        status: "Current session scores",
      },
      Recording: {
        title: "Performance Recording",
        status: "Record manual performances",
      },
      Playback: {
        title: "Preview",
        status: "Keyboard preview",
      },
      Logs: {
        title: "Runtime log",
        status: "In-memory messages",
      },
      Settings: {
        title: "Settings",
        status: "Placeholder only",
      },
    },
    actions: {
      disableAlwaysOnTop: "Disable always on top",
      enableAlwaysOnTop: "Always on top",
      logs: "Logs",
      openReleasePage: "Open release page",
      settings: "Settings",
      updateAvailable: "Update available",
      updateBadge: "NEW",
      userManual: "User Manual",
    },
    updateDialog: {
      titleFallback: "SkyMusicPlay Lite Update",
      latestVersion: "Latest version",
      updateKind: "Update kind",
      updateKindLabels: {
        alpha: "Alpha version",
        recommended: "Recommended update",
      },
      notesTitle: "Update notes",
      download: "Go to download",
      later: "Later",
      ignore: "Ignore this version",
      close: "Close update notice",
    },
    closeConfirm: {
      title: "Close SkyMusicPlay Lite?",
      description:
        "Current playback will stop after closing. Unsaved actions may be lost.",
      doNotAskAgain: "Don't ask again",
      closeFailed: "Failed to close the app. Please try again.",
      cancel: "Cancel",
      confirm: "Close",
    },
    dragImport: {
      title: "Drop scores here",
      description:
        "Release to import local score files. Supports .json / .txt / .skysheet.",
      disabledDescription:
        "Score import is disabled during playback. Stop playback first.",
    },
    workspace: {
      aria: "Workspace overview",
      scoreTitle: "Score",
      parsedNotes: "parsed notes",
      scoreDescription: "Use the Score section to import and select a score file.",
      playbackTitle: "Preview",
      previewRunning: "Preview running",
      previewIdle: "Preview idle",
      playbackDescription: "Use the Preview section to preview highlighted keys.",
      logsTitle: "Logs",
      logEntries: "log entries",
      logsDescription: "Use the Logs section to inspect runtime messages.",
    },
    home: {
      aria: "Home score list",
      emptyEyebrow: "Score list",
      emptyTitle: "No scores imported yet",
      emptyDescription:
        "Import JSON, TXT, or SkySheet score files from the Score page and they will appear here.",
      goToScore: "Go to Score import",
      listEyebrow: "Current session",
      listTitle: "Imported scores",
      importMore: "Import more",
      bpm: "BPM",
      notes: "Notes",
      selected: "Selected",
      select: "Click to select",
    },
    library: {
      aria: "Library page",
      importEyebrow: "Local scores",
      importTitle: "Import scores",
      importPickerFailed: "Could not open the score file picker. Please try again.",
      importDisabledDescription: "Stop playback before importing scores.",
      importDescription:
        "Import one or more SkyStudio-style JSON / TXT or SkySheet (.skysheet) score files.",
      importLabel: "Import .json / .txt / .skysheet",
      searchPlaceholder: "Search scores",
      headerSearchOpen: "Search scores",
      headerSearchClose: "Close search",
      sorting: {
        label: "Sort",
        editOrder: "Edit Order",
        done: "Done",
        modes: {
          custom: "Custom Order", "name-asc": "Name A–Z", "name-desc": "Name Z–A",
          "added-desc": "Newest Added", "added-asc": "Oldest Added",
          "duration-asc": "Shortest Duration", "duration-desc": "Longest Duration",
          "play-count-desc": "Most Played", "play-count-asc": "Least Played",
        },
        noAddedTime: "Addition timestamps are unavailable for this category.",
        likedTime: "Addition time means the time a song was liked.",
        searchDisabled: "Clear the search to reorder songs.",
        customHint: "Drag a row handle to reorder, or use Move up / Move down in the row menu.",
        pageHint: "Built-in songs can only be moved within the current page.",
        handle: "Drag to reorder; keyboard users can use the row menu",
        moveUp: "Move up", moveDown: "Move down",
        moved: "Moved {name} to position {position}",
      },
      locateCurrentScore: "Locate current score",
      locateCurrentScoreUnavailable: "No score is currently selected",
      categoriesTitle: "Categories",
      categoryBuiltIn: "Built-in",
      categoryLocalImports: "Local Imports",
      categoryConverted: "Converted",
      categoryPlaylists: "Playlists",
      categoryLiked: "Liked",
      categoryEmptyStates: {
        "built-in": {
          title: "No built-in scores yet",
          description: "Built-in score resources have not been added yet.",
        },
        "local-imports": {
          title: "Local Imports",
          description: "Use the import button to add local scores.",
        },
        converted: {
          title: "No converted scores yet",
          description: "Scores generated with V1 to V2 conversion will appear here.",
        },
        playlists: {
          title: "Playlists",
          description: "Create playlists and manage local scores in them.",
        },
        liked: {
          title: "Liked",
          description: "Liked local scores appear here.",
        },
      },
      tableTitle: "Local Imports",
      emptyEyebrow: "No scores",
      emptyTitle: "No scores imported yet",
      emptyDescription: "Use the import button above to choose JSON, TXT, or SkySheet score files.",
      likedEmptyTitle: "No liked scores yet",
      likedEmptyDescription: "Click the heart button on a score to add it to Liked.",
      playlistEmptyTitle: "Playlist is empty",
      playlistEmptyDescription:
        "Use the collect button on a score to add it to this playlist.",
      noPlaylistsTitle: "No playlists yet",
      noPlaylistsDescription:
        "Use the create playlist button in the sidebar to create one.",
      noSearchResultsTitle: "No matching scores found",
      noSearchResultsDescription: "Try a different keyword.",
      placeholderEyebrow: "Placeholder category",
      columns: {
        index: "#",
        title: "Title",
        source: "Source",
        liked: "Liked",
        playCount: "Plays",
        duration: "Duration",
      },
      scoreInfo: {
        title: "Score Information",
        loading: "Loading score information...",
        unknown: "Unknown",
        versionUnknown: "Version unknown",
        fields: {
          name: "Name",
          author: "Author",
          arranger: "Arranger",
          format: "Original source format/version",
          currentFormat: "Current score format",
          bpm: "BPM",
          duration: "Original duration",
          notes: "Notes",
          longNotes: "Long notes",
          playCount: "Completed plays",
        },
        formats: {
          skystudio: "SkyStudio",
          "scores-v2": "scores-v2",
          encrypted: "Encrypted score",
          skysheet: "SkySheet",
        },
      },
      builtInSource: "Built-in Score",
      localImport: "Local Import",
      likeAction: "Like",
      multiSelectAddToLiked: "Add to Liked",
      unlikeAction: "Unlike",
      likedLabel: "Liked",
      playThisScoreAction: "Play this score",
      playNextAction: "Play Next",
      addToQueueAction: "Add to Queue",
      addToPlaylist: "Add to Playlist",
      addToPlaylistDialogTitle: "Add to Playlist",
      createPlaylistAndAdd: "New Playlist",
      createPlaylistDialogTitle: "Create Playlist",
      defaultPlaylistName: "New Playlist",
      playlistTitlePlaceholder: "Enter playlist title",
      createPlaylistConfirm: "Create",
      playlistSongCount: "score(s)",
      playlistSongCountMeta: "{count} scores",
      playlistsTitle: "Playlists",
      createPlaylist: "Create Playlist",
      playAll: "Play All",
      renamePlaylist: "Rename",
      playlistMore: "More",
      renamePlaylistPrompt: "Enter a new playlist name",
      renamePlaylistDialogTitle: "Rename Playlist",
      renamePlaylistConfirm: "Save",
      renamePlaylistNameLabel: "Playlist name",
      deletePlaylist: "Delete Playlist",
      cancelDelete: "Cancel",
      confirmDelete: "Delete",
      noPlaylists: "No playlists yet.",
      closeDialog: "Close",
      closeMenu: "Close menu",
      moreActions: "More actions",
      multiSelectMode: "Select",
      multiSelectExit: "Exit selection",
      multiSelectSelectedCount: "{count} selected",
      multiSelectSelectAll: "Select all on page",
      multiSelectClear: "Clear selection",
      multiSelectDeleteSelected: "Delete selected",
      multiSelectDeleteTitle: "Delete scores",
      multiSelectCancel: "Cancel",
      multiSelectDeleteConfirm:
        "Delete the {count} selected score(s)? This cannot be undone.",
      multiSelectAddToPlaylist: "Add to playlist",
      multiSelectRemoveFromPlaylist: "Remove from playlist",
      deleteLocalSong: "Delete",
      deleteFromLocalImports: "Delete from Local Imports",
      moveToConverted: "Move to Converted",
      moveSelectedToConverted: "Move to Converted ({count})",
      moveSelectedKeepV1: "V1 scores staying in Local Imports: {count}",
      moveToLocalImports: "Move to Local Imports",
      exportLocalScore: "Export Score",
      exportingLocalScore: "Exporting…",
      upgradeToV2: {
        menuAction: "Upgrade to V2 (keep original score)",
        title: "Upgrade to V2",
        description:
          "A new V2 sustained-note score will be generated from the gaps between note groups. V1 does not contain key-release timing, so the generated durations are only automatic suggestions. The original V1 score will not be modified.",
        generatedNames: {
          conservative: "{songName} (V2 Conservative)",
          balanced: "{songName} (V2 Balanced)",
          connected: "{songName} (V2 Connected)",
          custom:
            "{songName} (V2 Custom {minimumSustainGapMs}-{releaseLeadMs}-{restGapThresholdMs}-{maxDurationMs}-{finalGroupDurationMs})",
        },
        newNameLabel: "New score name",
        sustainStyleLabel: "Sustain style",
        sustainStyles: {
          conservative: {
            label: "Conservative",
            description:
              "Sustains only clearly longer notes to reduce the number of sustained events.",
          },
          balanced: {
            label: "Balanced",
            description:
              "Balances sustain count and continuity; dense melodies may still sound interrupted.",
          },
          connected: {
            label: "Connected",
            description:
              "Adds sustain across more short gaps for smoother continuity and is recommended for sustain instruments.",
          },
          custom: {
            label: "Custom",
            description: "Adjust the five sustain values manually.",
          },
        },
        activeValuesSummary:
          "Gaps below {minimumSeconds} seconds stay as normal taps. Sustain estimates follow the score's overall and nearby rhythm, using {restSeconds} seconds as a rest reference. At least {releaseLeadMs} ms is left between release and the next group; each note is limited to {maximumSeconds} seconds.",
        activeValuesFallback: "Check the custom values below.",
        currentStyleEstimate:
          "The current style will add about {count} sustained notes.",
        profileEstimateFallback:
          "Correct the custom values to see the estimated sustained-note count.",
        customSettingsLabel: "Custom Settings",
        minimumSustainGapLabel: "Minimum sustain gap",
        minimumSustainGapHelp:
          "Gaps shorter than this stay as normal taps so rapid passages do not blur together.",
        releaseLeadLabel: "Release before next group",
        releaseLeadHelp:
          "Leaves at least this much time after release before the next group; sustain may end earlier.",
        restGapThresholdLabel: "Rest-gap reference",
        restGapThresholdHelp:
          "Used with the score's overall and nearby rhythm to estimate sustain and rests. Gaps above this reference may still receive sustain; notes end early before likely rests.",
        maximumDurationLabel: "Maximum note duration",
        maximumDurationHelp:
          "Each note's duration is limited to {seconds} seconds.",
        maximumDurationHelpFallback:
          "This value controls how long a single note can last.",
        finalGroupDurationLabel: "Final note-group duration",
        finalGroupDurationHelp:
          "The final note group lasts about {seconds} seconds by default.",
        finalGroupDurationHelpFallback:
          "This value controls the final note group's default duration.",
        millisecondsUnit: "ms",
        restoreRecommended: "Restore Recommended Settings",
        cancel: "Cancel",
        confirm: "Create V2 Score",
        creating: "Creating…",
        validation: {
          emptyName: "Enter a name for the new score.",
          invalidMinimumSustainGap:
            "Minimum sustain gap must be a number from 25 to 60000 ms.",
          invalidReleaseLead:
            "Release lead must be a number from 1 to 500 ms.",
          invalidRestGapThreshold:
            "The rest-gap threshold must be a number from 25 to 60000 ms.",
          invalidMaximumDuration:
            "Maximum note duration must be a number from 25 to 60000 ms.",
          invalidFinalDuration:
            "Final note-group duration must be a number from 25 to 60000 ms.",
          minimumGapExceedsRestThreshold:
            "Minimum sustain gap cannot exceed the rest-gap threshold.",
          minimumGapTooShortForReleaseLead:
            "Minimum sustain gap must be at least 25 ms longer than the release lead.",
          finalDurationExceedsMaximum:
            "Final note-group duration cannot exceed the maximum note duration.",
        },
      },
      removeFromLiked: "Remove from Liked",
      removeFromPlaylist: "Remove from Playlist",
      deleteLocalSongConfirm:
        "Delete “{songName}”? This will remove it from the local library, Liked, and all playlists.",
      deletePlaylistConfirm:
        "Delete playlist “{playlistName}”? The scores themselves will not be deleted.",
      selected: "Selected",
      playbackIndicators: {
        playing: "Playing",
        paused: "Paused",
        manual: "Manual playback",
        releasing: "Waiting for keys to release",
      },
      loadingScore: "Loading...",
      paginationAria: "Built-in score pagination",
      paginationPrevious: "Previous",
      paginationNext: "Next",
      paginationPagePrefix: "Page",
      paginationPageSuffix: "",
      paginationJumpAria: "Jump to a built-in score page",
      paginationPageOutOfRange:
        "Page is out of range. Enter a page from 1 to {pageCount}.",
      paginationShowing: "Showing {start}-{end} / {total}",
      paginationSearchResults: "Search results: {total}",
      playAction: "Play",
    },
    score: {
      panelTitle: "Score import area",
      panelDescription:
        "Import a SkyStudio-style JSON / TXT or SkySheet (.skysheet) score file as the preview source.",
      importLabel: "Import one or more .json / .txt / .skysheet score files",
      importedScoresAria: "Imported score files",
      importedScoresTitle: "Imported scores",
      emptyState: "Import a score file to start.",
      selectedStatus: "Selected",
      selectStatus: "Click to select",
      bpm: "BPM",
      notes: "Notes",
      unsupportedFile: "Only .json, .txt, and .skysheet score files are supported.",
      importErrors: {
        emptyFile: "Score file is empty.",
        encryptedSongNotesDecryptFailed:
          "Failed to decrypt the encrypted score. Please check whether the file is complete.",
        decryptedSongNotesInvalid:
          "Invalid encrypted score content. No valid notes were found after decryption.",
        invalidJson: "Score file is not valid JSON. Details: {jsonError}",
        topLevelNotArray: "Score file must contain a JSON array of songs.",
        emptySongArray: "Score file does not contain any songs.",
        songNotObject: "Song at index {songIndex} must be an object.",
        songFieldInvalid:
          "Song at index {songIndex} must have a {expectedType} {fieldName}.",
        songNotesInvalid: 'Song "{songName}" must have a songNotes array.',
        noteNotObject:
          'Note {noteIndex} in song "{songName}" must be an object.',
        noteTimeInvalid:
          'Note {noteIndex} in song "{songName}" must have a numeric time.',
        relativeTimeInvalid:
          'Score "{songName}" has invalid relative timing. The first note must be 0 and later delays cannot be negative.',
        noteKeyInvalid:
          'Note {noteIndex} in song "{songName}" must have a string key.',
        formatVersionInvalid:
          "Song at index {songIndex} has an invalid formatVersion. Only the numbers 1 and 2 are supported.",
        noteDurationInvalid:
          'Note {noteIndex} in song "{songName}" has an invalid duration. It must be a positive number of milliseconds no greater than 60000.',
        skysheetSongTypeUnsupported:
          'Item {songIndex} in the SkySheet array has unsupported type "{songType}". Only composed and recorded songs are supported.',
        skysheetAppUnsupported:
          'SkySheet song "{songName}" is from "{appName}". Only Sky songs are supported.',
        skysheetVersionUnsupported:
          'SkySheet {songType} song "{songName}" uses v{version}, but this app only supports up to v{latestVersion}.',
        skysheetFieldInvalid:
          'SkySheet song "{songName}" has an invalid {fieldName} field.',
        skysheetColumnTempoInvalid:
          'SkySheet song "{songName}" has an invalid tempo changer at column {columnIndex}. Only 0–3 are supported.',
        skysheetTrackInvalid:
          'Track {trackIndex} in SkySheet song "{songName}" is invalid.',
        skysheetNoteInvalid:
          'Note {noteIndex} in track {trackIndex} of SkySheet song "{songName}" is invalid.',
        skysheetLayerInvalid:
          'Note {noteIndex} in column {columnIndex} of SkySheet song "{songName}" has an invalid layer value.',
        skysheetNoteUnmappable:
          'Note {noteIndex} in track {trackIndex} of SkySheet song "{songName}" has pitch {pitch}, which cannot be mapped losslessly to the 15-key layout.',
        skysheetInstrumentUnsupported:
          'Legacy SkySheet song "{songName}" uses instrument "{instrumentName}", which cannot be mapped losslessly to the 15-key layout.',
        skysheetNoteDurationUnsupported:
          'A note in SkySheet song "{songName}" lasts {durationMs} ms, exceeding the 60000 ms limit, so it cannot be imported losslessly.',
        scoreFileTooLarge:
          "Score file is too large. The maximum supported size is {maxMiB} MB.",
        skysheetTooManyTracks:
          "SkySheet song has too many tracks (maximum {maxTracks}).",
        skysheetTooManyNotes:
          "SkySheet song has too many notes (maximum {maxNotes}).",
        skysheetTooManyColumns:
          "SkySheet song has too many columns (maximum {maxColumns}).",
        skysheetBpmOutOfRange:
          "SkySheet song BPM {bpm} is outside the supported range ({minBpm}–{maxBpm}).",
        skysheetTimeOutOfRange:
          "SkySheet song time {timeMs} ms is outside the supported range (0–{maxTimeMs} ms).",
      },
    },
    playbackScorePreview: {
      keyboard: "Live keys",
      keyboardAria: "Current live key state",
      timeline: "Score stream",
      timelineAria: "Current playback score stream",
      emptyTimeline: "Play a score to see it here in real time",
      loadingTimeline: "Loading score…",
      unavailableTimeline: "This score cannot be displayed right now",
    },
    scoreRecording: {
      panelTitle: "Recording Controls",
      description:
        "Start recording, switch to Sky to play, then return here to stop and save.",
      visualization: {
        keyboard: "Live keys",
        keyboardAria: "15-key performance state",
        timeline: "Score flow",
        timelineAria: "Live recorded score",
        emptyTimeline: "Your score will appear here as you record",
      },
      guide: {
        title: "How to record",
        steps: [
          {
            title: "Start recording",
            description: "Make sure Sky is running, then start recording.",
          },
          {
            title: "Play in Sky",
            description:
              "Switch to Sky and perform using your current key mapping.",
          },
          {
            title: "Stop and save",
            description:
              "Return to Lite, stop recording, name it, and save it to your local library.",
          },
        ],
      },
      idle: "Ready to record",
      start: "Start recording",
      starting: "Starting...",
      recording: "Recording",
      stop: "Stop recording",
      stopping: "Stopping...",
      cancel: "Cancel",
      cancelling: "Cancelling...",
      recordedNotes: "Recorded notes: {count}",
      completed: "Recording complete",
      completedInMemory:
        "This recording has not been saved. Name and save it, or record again.",
      scoreNameLabel: "Score name",
      scoreNamePlaceholder: "Enter a score name",
      saveRecording: "Save recording",
      saving: "Saving...",
      recordAgain: "Record again",
      emptyName: "Enter a score name before saving.",
      saveInvalidRecording: "The recording is invalid and cannot be saved.",
      saveSucceeded: 'Saved "{name}" to the local library.',
      saveFailed:
        "The recording could not be saved. It is still available, so you can try again.",
      skyNotDetected: "Sky was not detected. Start Sky and try again.",
      duplicateMapping:
        "Duplicate key bindings must be resolved in Settings before recording.",
      startFailed:
        "Recording could not start. Check the Sky window and key mapping, then try again.",
      stopFailed:
        "Recording could not stop. Try again; the current recording remains active.",
      cancelFailed:
        "Recording could not be cancelled. Try again; the current recording remains active.",
      stopWarning:
        "Recording stopped, but cleanup reported a warning. The result may be incomplete.",
      stopWarningNoValidNotes:
        "Recording stopped with a cleanup warning, and no valid notes were recorded.",
      cancelWarning:
        "Recording was cancelled, but cleanup reported a warning.",
      autoCancelWarning:
        "The Sky window changed, so recording was cancelled, but cleanup reported a warning.",
      startCleanupWarning:
        "Recording did not start normally and was ended, but cleanup reported a warning.",
      lifecycleSetupFailed:
        "Recording started, but window-change monitoring could not be set up. Stop or cancel this recording.",
      autoCancelFailed:
        "The Sky window changed, but automatic cancellation failed. Return to the app and cancel again.",
      noValidNotes: "No valid notes were recorded.",
      targetChanged:
        "The Sky window closed or changed, so the recording was cancelled.",
      startedLog: "Performance recording started.",
      stoppedLog: "Performance recording stopped.",
      cancelledLog: "Performance recording cancelled.",
      autoCancelledLog:
        "Performance recording was automatically cancelled because the Sky window closed or changed.",
    },
    bottomPlayer: {
      aria: "Bottom player",
      currentScore: "Current score",
      noScore: "No score selected",
      bpm: "BPM",
      notes: "Notes",
      state: "State",
      output: "Output",
      states: {
        idle: "Idle",
        playing: "Playing",
        paused: "Paused",
        finished: "Finished",
      },
      manualStates: {
        idle: "Idle",
        starting: "Starting manual playback",
        active: "Manual playback active",
        tail: "Releasing held notes",
        finished: "Manual playback finished",
        error: "Manual playback error",
      },
      outputModes: {
        preview: "Preview",
        experimentalForeground: "Foreground playback",
        experimentalTargetWindow: "Background playback",
      },
      realInputWarning: "Real input will be sent",
      enablePreviewAudio: "Enable preview audio",
      disablePreviewAudio: "Disable preview audio",
      previewInstrument: "Preview instrument",
      previewVolume: "Preview volume",
      previewInstruments: { piano: "Piano", guitar: "Guitar" },
      v2Score: "V2 score",
      loadingScore: "Loading score...",
      expandVisualization: "Expand performance visualization",
      collapseVisualization: "Collapse performance visualization",
      controlsAria: "Bottom playback controls",
      play: "Play",
      pause: "Pause",
      resume: "Resume",
      stop: "Stop",
      manualStep: "Play next note",
      manualStepTooltip: "Manual playback: click to step manually, hold to follow score timing",
      next: "Next",
      progress: "Progress",
      queue: "Queue",
      queuePanelTitle: "Playback Queue",
      queueEmpty: "Queue is empty.",
      queueClear: "Clear",
      queueCurrent: "Current",
      queueRemove: "Remove",
      queueMissingSong: "Unavailable score",
      queueMissingSongDescription:
        "This score is no longer in the current library.",
      optionsAria: "Playback options",
      mode: "Mode",
      delay: "Delay",
      speed: "Speed",
      playbackModes: {
        sequence: "Sequence",
        "repeat-one": "Repeat one",
        "repeat-all": "Repeat all",
      },
      repeat: "Repeat",
      repeatAria: {
        sequence: "Repeat is off. Click to enable repeat all.",
        "repeat-one": "Repeat one is on. Click to turn repeat off.",
        "repeat-all": "Repeat all is on. Click to switch to repeat one.",
      },
      shuffle: "Shuffle",
      shuffleDisabled: "Shuffle is off. Click to turn it on.",
      shuffleEnabled: "Shuffle is on. Click to turn it off.",
    },
    playerScoreVisualization: {
      aria: "Performance visualization",
      close: "Collapse performance visualization",
      loading: "Loading score…",
      unavailable: "This score cannot be displayed right now",
      keyboard: "15-key keyboard",
      keyboardAria: "Current 15-key performance state",
      score: "Score",
      scoreAria: "Current playback score page",
      emptyScore: "This score has no notes that can be displayed",
    },
    logs: {
      alwaysOnTopChangeFailed:
        "Failed to change always-on-top state: {error}",
      panelTitle: "Log area",
      panelDescription: "Runtime messages will appear here.",
      emptyState: "No log entries yet.",
      groups: {
        experimentalInput: "Experimental Input",
        imports: "Imports",
        playback: "Playback",
        system: "System",
      },
      appReady: "App layout is ready.",
      importedScores: "Imported {count} score(s) from {fileName}.",
      importedScoresFromFiles:
        "Imported {count} score(s) from {fileCount} file(s).",
      localScoreExported:
        "Exported “{fileName}”. You can share this file directly.",
      localScoreExportFailed: "Failed to export “{songName}”: {error}",
      exportedScoreFolderOpenFailed:
        "The score was exported, but the export folder could not be opened. File: {path}; error: {error}",
      importFailed: "Failed to import {fileName}: {error}",
      noSelectedScore: "Import and select a score first.",
      previewStopped: "Preview stopped.",
      previewPaused: "Preview paused.",
      previewResumed: "Preview resumed.",
      previewStarted: "Preview started.",
      previewStartedFromSong: "Started previewing imported score: {songName}.",
      previewStartedWithOptions:
        "Started previewing imported score: {songName}. Speed: {speed}x; note interval delay: {delayMs} ms.",
      playingPreviewKey: "Playing preview key: {key}",
      playbackError: "Playback preview error: {error}",
      builtInScoreLoadFailed: "Built-in score failed to load: {songName}",
      previewFinished: "Preview finished.",
      repeatOneTriggered: "Repeat one: replaying {songName}.",
      repeatAllTriggered: "Repeat all: playing next score {songName}.",
      queueItemAdded: "Added to queue: {songName}.",
      queuePlayNextAdded: "Set to play next: {songName}.",
      queueItemRemoved: "Removed from queue: {songName}.",
      queueCleared: "Queue cleared.",
      queueNextTriggered: "Queue: playing {songName}.",
      queueUnknownSong: "Unknown score",
      queueItemAlreadyExists: "This score is already in the playback queue",
      playlistSongAlreadyExists: "Already in playlist: {songName}",
      duplicateImportSkipped: "Skipped duplicate score: {songName}",
      duplicateImportSkippedSummary: "Skipped {count} existing score(s).",
      importBlockedDuringPlayback:
        "Import was blocked while playback is active. Please stop playback first.",
      scoreUpgradePlaybackBlocked:
        "Score upgrade is unavailable during playback. Stop playback first.",
      scoreUpgradePlaybackStartBlocked:
        "A V2 score is being created. Playback cannot start yet.",
      scoreUpgradeMutationBlocked:
        "Local score files are being organized. Try upgrading again shortly.",
      scoreUpgradeAlreadyInProgress:
        "A V2 score is already being created. Please do not submit again.",
      scoreUpgradeSourceLoadFailed:
        "Failed to load the V1 score for upgrade: {songName}",
      scoreUpgradeAlreadyV2:
        "This score is already V2 and cannot be upgraded again.",
      scoreUpgradeUnknownFormat:
        "This score could not be confirmed as V1. Upgrade was cancelled.",
      scoreUpgradeEmptyScore: "The score has no valid notes to convert.",
      scoreUpgradeInvalidOptions:
        "The V2 upgrade settings are invalid. Review them and try again.",
      scoreUpgradeDuplicate:
        "A V2 score with identical content already exists: “{songName}”.",
      scoreUpgradeStorageFailed:
        "Failed to save V2 score {songName}: {error}",
      scoreUpgradeSucceeded: "Created V2 score: {songName}",
      scoreUpgradeFailed: "Failed to create V2 score: {error}",
      localScoreDeleteFailed:
        "Failed to delete local score file for {songName}: {error}",
      localScoreLoadFailed:
        "Failed to load local score file for {songName} ({songId}): {error}",
      localScoreRecoveryFallbackUsed:
        "The local score file is unavailable. Using the migration recovery copy for {songName} ({songId}): {error}",
      localScoreMissingRemoved:
        "The score file is missing and was removed from the library: {songName}",
      missingLocalScoresRemoved:
        "Removed {count} local scores whose files were missing.",
      missingLocalScoresScanFailed:
        "Failed to check local score files. Library data was kept.",
      importedScoreStorageUntrusted:
        "The current local-score directory differs from the saved directory. All library data was kept.",
      orphanedLocalScoresRecovered:
        "Recovered {count} score(s) from managed local files.",
      importedScoreReconcileSucceeded:
        "Organized local score files: created {createdCount}, renamed {renamedCount}.",
      importedScoreReconcileFailed:
        "Failed to organize local score file for {songName} ({songId}): {error}",
      importedScoreReconcileFailedSummary:
        "{count} local score file(s) failed to organize. Library data was kept.",
      importedScoreReconcileCommandFailed:
        "Failed to organize local score files. Library data was kept: {error}",
      selectedSongNotInCurrentView:
        "The selected score is no longer in the current list.",
      manualNextTriggered: "Skipped to next score: {songName}",
      manualNextUnavailable: "No next score available.",
      appDataLoaded: "Restored local app data.",
      appDataMissing: "No local app data found. Defaults are active.",
      appDataInvalid: "Local app data is invalid. Defaults are active.",
      appDataLoadFailed: "Failed to load local app data. Defaults are active: {error}",
      appDataSaveFailed: "Failed to save local app data: {error}",
      experimentalWindowListRefreshed:
        "Refreshed candidate windows: {count}.",
      experimentalWindowListFailed: "Failed to refresh windows: {error}",
      experimentalSkyWindowDetected: "Detected Sky window: {title}",
      experimentalSkyWindowConnected: "Automatically connected to the Sky window.",
      experimentalSkyWindowDisconnected: "Sky closed; cleared the stale window and waiting to reconnect.",
      experimentalSkyWindowReconnected: "Reconnected to the Sky window; playback was not resumed automatically.",
      experimentalSkyWindowNotFound:
        "Sky window was not detected. You can select a candidate manually.",
      experimentalSkyWindowFailed: "Failed to detect Sky window: {error}",
      experimentalInputEnabled: "Experimental input enabled.",
      experimentalInputDisabled: "Experimental input disabled.",
      experimentalPlaybackStarted:
        "Background playback started: {songName} -> {target}.",
      experimentalPlaybackPaused: "Experimental playback paused.",
      experimentalPlaybackResumed: "Experimental playback resumed.",
      experimentalPlaybackStopped: "Experimental playback stopped.",
      manualPlaybackStarted: "Manual note playback started: {songName}.",
      manualPlaybackStopped: "Manual note playback stopped.",
      manualPlaybackFailed: "Manual note playback failed: {error}",
      experimentalPlaybackStoppedBecauseSkyClosed: "Sky closed; target-window playback was stopped safely.",
      experimentalPlaybackFinished: "Experimental playback finished.",
      scoreHasNoPlayableNotes:
        "This score has no playable notes, so playback was not started.",
      experimentalPlaybackSentKeys: "Experimental playback sent keys: {keys}",
      experimentalPlaybackGroupedYes: "yes",
      experimentalPlaybackGroupedNo: "no",
      experimentalPlaybackTargetInvalid:
        "Experimental playback stopped because the target window is unavailable: {error}",
      experimentalPlaybackCommandFailed:
        "Background playback failed. Select the game window again or try foreground playback.",
      experimentalInputModeSelected: "Real playback method selected: {mode}",
      experimentalTargetWindowMethodSelected:
        "Target-window message method selected: {method}",
      experimentalTargetWindowProfileSelected:
        "Target-window compatibility profile selected: {profile}",
      experimentalTargetWindowActivationPreflightStarted:
        "Target window activation preflight started: hwnd={targetHwnd}; method={method}; profile={profile}",
      experimentalTargetWindowActivationPreflightSucceeded:
        "Target window activation preflight completed: hwnd={targetHwnd}; method={method}; profile={profile}",
      experimentalTargetWindowActivationPreflightFailed:
        "Target window activation preflight failed; playback was not started: hwnd={targetHwnd}; method={method}; profile={profile}; error={error}",
      experimentalTargetWindowMissing:
        "No target window is selected. Open Sky, then go to Settings, refresh the window list, and select the Sky window.",
      experimentalSavedTargetWindowUnavailable:
        "The previously selected target window is unavailable. Open Sky, then go to Settings, refresh the window list, and select the Sky window again.",
      experimentalSavedTargetWindowUnavailableShort:
        "The previously selected target window is unavailable. Go to Settings, refresh the window list, and select the Sky window again.",
      experimentalInputPreferencesRestored:
        "Restored experimental input settings.",
      experimentalRestoredTargetWindow:
        "Restored previous target window: {target}",
      experimentalRestoredTargetWindowMissing:
        "Previous target window was not found after refreshing windows: {target}",
      experimentalRestoredTargetWindowSendFailed:
        "The saved game window cannot receive keys. Detect or select the window again.",
      globalHotkeyRegisterFailed:
        "Failed to register global hotkey: {shortcut}",
      shortcutRecordingSuspendFailed:
        "Failed to start shortcut recording because registered global shortcuts could not be suspended.",
      globalHotkeyUnavailable:
        "Hotkey {shortcut} may already be used by the system or another app. Please choose another key.",
      globalHotkeyUnsupported:
        "This hotkey cannot be registered globally. Please choose another key.",
      foregroundPlaybackCountdownStarted:
        "Foreground playback countdown started. Manually switch to the game window before the countdown ends. If the game is running as administrator, this app must also be started as administrator.",
      foregroundPlaybackCountdownCancelled:
        "Foreground playback countdown cancelled.",
      foregroundPlaybackFocusReminder:
        "Experimental input is sent to the current foreground window only. Manually switch to the game window before the countdown ends.",
      foregroundPlaybackStarted:
        "Experimental foreground playback started: {songName}. Keep the game window foreground.",
      foregroundPlaybackPaused: "Experimental foreground playback paused.",
      foregroundPlaybackResumed: "Experimental foreground playback resumed.",
      foregroundPlaybackStopped: "Experimental foreground playback stopped.",
      foregroundPlaybackFinished: "Experimental foreground playback finished.",
      foregroundPlaybackKeySendFailed:
        "Experimental foreground key send failed: {error}",
    },
    settings: {
      aria: "Settings placeholder",
      systemTitle: "System settings",
      appInfoTitle: "App Info",
      logDirectory: "Log Directory",
      appVersion: "SkyMusicPlay Lite Version",
      language: "Language",
      confirmBeforeExit: "Confirm before exiting",
      confirmBeforeExitDescription:
        "Show a confirmation prompt when closing the app.",
      theme: "Theme",
      systemTheme: "System",
      accentColor: "Accent color",
      uiScale: "UI Size",
      uiScaleOptions: {
        "1": "100% Standard",
        "1.1": "110% Comfortable",
        "1.2": "120% Large",
      },
      accentColorHex: "HEX accent color",
      accentColorPicker: "Choose accent color",
      accentColorReset: "Reset",
      defaultPage: "Default page",
      home: "Library",
      keyMappingCancelHint: "Press Escape to cancel",
      keyMappingClickHint: "Click, then press a key",
      keyMappingListening: "Waiting for key...",
      keyMappingTitle: "Key mapping",
      experimentalInputTitle: "Real playback",
      experimentalInputDescription:
        "Send score keys to the game, or preview them only inside the app.",
      experimentalInputWarning:
        "Some games or windows may reject background input. Administrator permission may be required. Follow the game rules.",
      experimentalInputRefreshWindows: "Refresh Windows",
      experimentalInputRefreshing: "Refreshing...",
      experimentalInputDetectSkyWindow: "Detect Sky Window",
      experimentalInputDetecting: "Detecting...",
      experimentalSkyMonitorStatuses: {
        inactive: "Automatic monitoring is inactive",
        waiting: "Waiting for Sky to start",
        connected: "Automatically connected to Sky",
        reconnecting: "Sky closed; waiting to reconnect",
        "manual-target": "Using a manually selected target window",
      },
      experimentalInputEnable: "Real playback",
      experimentalInputOffDescription:
        "When off, keys are previewed only inside the app.",
      experimentalInputOnDescription:
        "When on, keys are sent to the game window.",
      experimentalPlaybackMethod: "Playback method",
      experimentalInputNoWindows: "No candidate windows yet.",
      experimentalCurrentTargetWindowLabel: "Current available target window",
      experimentalSavedTargetWindowLabel: "Saved target window",
      experimentalSavedTargetWindowMissingHint:
        "Saved window not found. Refresh or detect again.",
      experimentalInputHwndLabel: "HWND",
      experimentalInputUntitledWindow: "Untitled window",
      experimentalInputUnknownProcess: "Unknown process",
      experimentalInputUnknownClass: "Unknown class",
      experimentalPlaybackStatusLabel: "Experimental playback",
      experimentalPlaybackIdle: "Idle",
      experimentalPlaybackRunning: "Sending",
      experimentalTargetWindowMode: "Background playback (recommended)",
      experimentalTargetWindowModeDescription:
        "Select the Sky window and the app will try to send keys to it.",
      experimentalTargetWindowModeHelp:
        "Works for most cases. Refresh or detect if the window is missing.",
      experimentalTargetWindowMessageMethod: "Message delivery method",
      experimentalTargetWindowMessageMethods: {
        "post-message": "PostMessage (default)",
        "send-message": "SendMessage (compatibility)",
      },
      experimentalTargetWindowMessageMethodHint:
        "Keep the default option unless target-window playback fails, misses notes, or does not respond.",
      experimentalTargetWindowCompatibilityProfile:
        "Compatibility profile",
      experimentalTargetWindowCompatibilityProfiles: {
        standard: "Standard",
        "legacy-vkscan-zero-lparam": "Compatibility A",
        "legacy-vkscan-scan-lparam": "Compatibility B",
        "grouped-legacy": "Grouped key compatibility",
        "legacy-activate-scan-lparam":
          "Background playback boost (recommended)",
      },
      experimentalTargetWindowCompatibilityHint:
        "Try grouped key compatibility if chords or simultaneous keys are unstable.",
      experimentalTargetWindowKeyHoldMs: "Key hold duration (ms)",
      experimentalForegroundMode: "Foreground playback (fallback)",
      experimentalForegroundModeDescription:
        "Keep the game in front and use regular simulated keyboard input.",
      experimentalForegroundModeHelp:
        "A countdown starts before playback. Switch to the game before it ends.",
      experimentalForegroundStatusLabel: "Foreground playback",
      experimentalForegroundStates: {
        idle: "Idle",
        countdown: "Countdown",
        playing: "Playing",
        paused: "Paused",
        stopped: "Stopped",
        finished: "Finished",
        error: "Error",
      },
      experimentalTargetWindowListHint:
        "Refresh or detect again if the window is not found.",
      keyboardShortcutsTitle: "Shortcuts",
      keyboardShortcutWarning:
        "Global shortcuts support F1-F24 or combinations using Ctrl, Alt, or Shift. Bare ordinary keys work only in app.",
      keyboardShortcutActions: {
        pauseResume: "Pause / Resume",
        manualStep: "Play next note",
        next: "Next",
        stop: "Stop",
      },
      keyboardShortcutScopes: {
        global: "Global",
        inApp: "In app",
      },
      keyboardShortcutListening: "Press a new shortcut...",
      keyboardShortcutNotSet: "Not set",
      keyboardShortcutClear: "Clear",
      keyboardShortcutDuplicate: "That shortcut is already used by another action.",
      keyboardShortcutUnchanged:
        "This shortcut matches the current setting. No changes were made.",
      keyboardShortcutUnsafeGlobal:
        "Bare ordinary keys cannot be global shortcuts because they would interfere with normal keyboard input. The scope was changed to In app.",
      keyboardShortcutGlobalFailed:
        "Failed to register the global shortcut because it may be used by the system or another app. The scope was changed to In app.",
      keyboardShortcutRecordingFailed:
        "Shortcut recording could not start because existing global shortcuts were not safely suspended. Please try again.",
      keyboardShortcutMappingActive: "Finish the current key mapping first.",
      keyboardShortcutResetLabel: "Shortcut preset",
      keyboardShortcutReset: "Reset shortcuts",
      keyboardShortcuts: [
        { key: "Ctrl + Space", label: "Pause / Resume" },
        { key: "Ctrl + ArrowRight", label: "Next" },
        { key: "F9", label: "Stop" },
      ],
    },
  },
} as const;

export type UiText = (typeof uiText)[LanguageCode];
