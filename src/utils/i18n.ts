import type { AudioCategory } from '../types/lesson';

export interface GuideStep {
  number: number;
  title: string;
  description: {
    en: string;
    vi: string;
  };
}

export const EFFORTLESS_GUIDE_STEPS: GuideStep[] = [
  {
    number: 1,
    title: 'Text Article (PDF)',
    description: {
      en: 'Read and review the article 1–2 times a day. Use a dictionary for difficult words if needed, but do NOT "study" or try to memorize it.',
      vi: 'Đọc lướt và xem lại bài viết 1–2 lần mỗi ngày. Có thể tra từ khó nếu cần, nhưng KHÔNG học thuộc lòng hay cố ghi nhớ.',
    },
  },
  {
    number: 2,
    title: 'Vocabulary Lesson (MP3)',
    description: {
      en: 'Listen to the vocabulary audio a few times. Just listen naturally — do not try to memorize the words.',
      vi: 'Nghe file Vocabulary vài lần. Chỉ cần nghe thoải mái để làm quen ngữ cảnh — không cố học thuộc từ vựng.',
    },
  },
  {
    number: 3,
    title: 'Mini-Story Lesson (MP3)',
    description: {
      en: 'Most important lesson! First time just listen. Then pause after each question and answer loudly in 1–2 words as fast as possible. Repeat many times daily.',
      vi: 'Bài quan trọng nhất! Lần đầu chỉ nghe; sau đó bấm tạm dừng sau mỗi câu hỏi và trả lời to thật nhanh (chỉ cần 1–2 từ). Nghe lặp lại nhiều lần mỗi ngày.',
    },
  },
  {
    number: 4,
    title: 'Point of View Mini-Story (MP3)',
    description: {
      en: 'If the set includes Point of View, listen carefully a few times to absorb grammar fluency naturally — without thinking about grammar rules.',
      vi: 'Nếu bài học có file Point of View, hãy nghe kỹ vài lần để ngấm ngữ pháp một cách tự nhiên mà không cần suy nghĩ về quy tắc ngữ pháp.',
    },
  },
  {
    number: 5,
    title: 'Audio Article / Main Audio (MP3)',
    description: {
      en: 'Listen many times every day. Relax and enjoy it until you understand 100% instantly and automatically.',
      vi: 'Nghe bài đọc chính nhiều lần mỗi ngày. Thư giãn và thưởng thức cho đến khi hiểu 100% ngay lập tức và tự động.',
    },
  },
  {
    number: 6,
    title: 'Commentary (MP3 · Optional)',
    description: {
      en: 'Least important lesson. Listen once if available and understandable; skip it if it feels too difficult.',
      vi: 'Bài ít quan trọng nhất. Nghe 1 lần nếu có và thấy hiểu được; nếu thấy quá khó thì có thể bỏ qua.',
    },
  },
];

export interface LessonComponentGuide {
  id: string;
  name: { en: string; vi: string };
  importance: { en: string; vi: string };
  format: string;
  summary: { en: string; vi: string };
}

export interface MiniStoryRule {
  number: number;
  trigger: { en: string; vi: string };
  action: { en: string; vi: string };
}

export interface ScheduleRule {
  metric: { en: string; vi: string };
  label: { en: string; vi: string };
  detail: { en: string; vi: string };
}

export const EFFORTLESS_LESSON_COMPONENTS: LessonComponentGuide[] = [
  {
    id: 'pdf',
    name: { en: 'Text Article', vi: 'Bài đọc văn bản (Text Article)' },
    importance: { en: 'Step 1 · Read & Review', vi: 'Bước 1 · Đọc làm quen' },
    format: 'PDF',
    summary: {
      en: 'Read it a couple of times each day and review new words with a dictionary if needed. Never treat it like a textbook to study or memorize.',
      vi: 'Đọc vài lần mỗi ngày và xem qua từ mới (dùng từ điển nếu cần). Không học như sách giáo khoa và không cố học thuộc.',
    },
  },
  {
    id: 'vocab',
    name: { en: 'Vocabulary Lesson', vi: 'Bài từ vựng (Vocabulary)' },
    importance: { en: 'Step 2 · Listen Only', vi: 'Bước 2 · Chỉ nghe' },
    format: 'MP3',
    summary: {
      en: 'Just listen a few times a day. Let meanings sink in through A.J.’s explanations without trying to memorize definitions.',
      vi: 'Chỉ cần nghe vài lần mỗi ngày để ngấm nghĩa qua lời giải thích tự nhiên, tuyệt đối không cố nhồi nhét ghi nhớ.',
    },
  },
  {
    id: 'ms',
    name: { en: 'Mini-Story Lesson', vi: 'Bài Mini-Story' },
    importance: { en: 'Step 3 · Most Important', vi: 'Bước 3 · Quan trọng nhất' },
    format: 'MP3',
    summary: {
      en: 'The most powerful lesson in the system. Listen many times daily for at least a week, pausing at first to shout short 1–2 word answers as quickly as you can.',
      vi: 'Phần mạnh mẽ và quan trọng nhất của hệ thống. Nghe nhiều lần mỗi ngày suốt ít nhất 1 tuần, ban đầu bấm Pause để hét to câu trả lời ngắn 1–2 từ thật nhanh.',
    },
  },
  {
    id: 'pov',
    name: { en: 'Point of View Mini-Stories', vi: 'Bài Point of View' },
    importance: { en: 'Step 4 · If Included', vi: 'Bước 4 · Nếu bài có' },
    format: 'MP3',
    summary: {
      en: 'Improves grammar fluency without studying rules. Just relax and listen carefully to the same story told from different timeframes.',
      vi: 'Giúp phản xạ ngữ pháp tự nhiên không cần học quy tắc. Chỉ cần thư giãn và lắng nghe cùng một câu chuyện ở các mốc thời gian khác nhau.',
    },
  },
  {
    id: 'main',
    name: { en: 'Audio Article', vi: 'Bài nghe chính (Audio Article)' },
    importance: { en: 'Step 5 · Deep Repetition', vi: 'Bước 5 · Nghe sâu lặp lại' },
    format: 'MP3',
    summary: {
      en: 'Relax, enjoy, and listen several times every day for a week or more. Your goal is 100% instant, automatic comprehension.',
      vi: 'Thư giãn và nghe nhiều lần mỗi ngày suốt ít nhất 1 tuần. Mục tiêu là nghe hiểu 100% ngay lập tức một cách tự động.',
    },
  },
  {
    id: 'commentary',
    name: { en: 'Commentaries', vi: 'Bài bình luận (Commentary)' },
    importance: { en: 'Step 6 · Least Important', vi: 'Bước 6 · Ít quan trọng nhất' },
    format: 'MP3',
    summary: {
      en: 'Extra talks about the topic that may sound difficult. Listen once if you enjoy it, or skip it completely if it feels too hard.',
      vi: 'Phần nói chuyện mở rộng về chủ đề, thường khá khó. Bạn có thể nghe 1 lần cho biết hoặc bỏ qua nếu thấy quá khó hiểu.',
    },
  },
];

export const MINI_STORY_THREE_THINGS: MiniStoryRule[] = [
  {
    number: 1,
    trigger: {
      en: 'A.J. makes a statement',
      vi: 'A.J. nói một câu khẳng định',
    },
    action: {
      en: 'Just react out loud: say "Ahhhh" or "Ohhhh".',
      vi: 'Chỉ cần phản hồi thành tiếng: nói "Ahhhh" hoặc "Ohhhh".',
    },
  },
  {
    number: 2,
    trigger: {
      en: 'A.J. asks a question you know',
      vi: 'A.J. hỏi câu bạn đã biết đáp án',
    },
    action: {
      en: 'Answer loudly right away — only 1 or 2 words are needed, not a full sentence.',
      vi: 'Trả lời to ngay lập tức — chỉ cần 1–2 từ, không cần nói cả câu dài.',
    },
  },
  {
    number: 3,
    trigger: {
      en: 'A.J. asks a question you don’t know',
      vi: 'A.J. hỏi câu bạn chưa biết đáp án',
    },
    action: {
      en: 'Yell a guess immediately (1 or a few words). Speed matters, not being exact!',
      vi: 'Đoán đại và nói to ngay lập tức (1 vài từ). Tốc độ là quan trọng nhất, không cần đúng!',
    },
  },
];

export const DAILY_SCHEDULE_RULES: ScheduleRule[] = [
  {
    metric: { en: '1 Set / 7+ Days', vi: '1 Bộ / 7+ Ngày' },
    label: { en: 'One Lesson Set Per Week (or More)', vi: 'Học sâu 1 bộ bài ít nhất 1 tuần' },
    detail: {
      en: 'Listen to only ONE lesson set every day for at least a full week — even if it feels easy. If difficult, stay on one set for 4 to 10 weeks.',
      vi: 'Chỉ học đúng 1 bộ bài mỗi ngày trong tối thiểu 1 tuần, kể cả khi thấy bài dễ. Nếu thấy khó, có thể nghe lặp lại 1 bộ từ 4 đến 10 tuần.',
    },
  },
  {
    metric: { en: '1–2 Hours / Day', vi: '1–2 Giờ / Ngày' },
    label: { en: 'Daily Listening Volume', vi: 'Thời lượng nghe mỗi ngày' },
    detail: {
      en: 'Listen at least 1 hour daily (2 hours is best). Split it easily: 30m morning, 30m commute, 30m lunch, 30m going home, and 30m before sleep.',
      vi: 'Nghe tối thiểu 1 giờ/ngày (tốt nhất 2 giờ). Có thể chia nhỏ: 30 phút sáng, 30 phút đi làm, 30 phút buổi trưa, 30 phút về nhà và 30 phút trước khi ngủ.',
    },
  },
  {
    metric: { en: '2x+ Every Day', vi: 'Tối thiểu 2 lần/ngày' },
    label: { en: 'Repeat All Files in the Set', vi: 'Nghe đủ các file trong bộ bài' },
    detail: {
      en: 'Every day, listen to every lesson file in the active set at least twice, prioritizing the Mini-Story and Audio Article.',
      vi: 'Mỗi ngày nghe toàn bộ các file trong bộ bài đang học ít nhất 2 lần, trong đó ưu tiên nghe nhiều nhất Mini-Story và Audio Article.',
    },
  },
  {
    metric: { en: 'Speed & Relax', vi: 'Tốc độ & Thư giãn' },
    label: { en: 'Make It a Game, Never Study Grammar', vi: 'Chơi trò phản xạ, không học ngữ pháp' },
    detail: {
      en: 'Start from the first lessons at the top. Never think about grammar rules or worry about mistakes — if bored, try answering Mini-Story questions faster and faster.',
      vi: 'Bắt đầu từ những bài đầu tiên trên cùng. Đừng lo sai hay nghĩ về ngữ pháp; nếu thấy dễ hãy biến Mini-Story thành trò chơi trả lời nhanh hơn nữa.',
    },
  },
];

export const AUDIO_CATEGORY_DESCRIPTIONS: Record<
  AudioCategory,
  { en: string; vi: string }
> = {
  main: {
    en: 'Core lesson talk or article',
    vi: 'Bài nghe chính của bài học',
  },
  vocabulary: {
    en: 'Key words and phrases explained in context',
    vi: 'Giải thích từ vựng và cụm từ',
  },
  'mini-story': {
    en: 'Interactive question & answer story drill',
    vi: 'Luyện phản xạ hỏi – đáp nhanh',
  },
  'point-of-view': {
    en: 'Same story told across different tenses/perspectives',
    vi: 'Kể lại câu chuyện ở các thì / góc nhìn khác nhau',
  },
  other: {
    en: 'Additional lesson recording',
    vi: 'File audio bổ sung trong bài học',
  },
};

export const UI_TEXT = {
  en: {
    brandTitle: 'Effortless English',
    brandSubtitle: 'Lesson Library',
    navLibrary: 'Lesson Library',
    navGuide: 'Learning Guide',
    navSettings: 'Settings',
    libraryKicker: 'Personal Study Studio',
    librarySubtitle: (total: number, curricula: number) =>
      `${total} ${total === 1 ? 'lesson' : 'lessons'} across ${curricula} ${curricula === 1 ? 'curriculum' : 'curricula'}`,
    driveSection: 'Public Drive Library',
    syncDrive: 'Refresh Library',
    syncingDrive: 'Loading lessons...',
    searchPlaceholder: 'Search lessons, curricula, or files...',
    allCollections: 'All Curricula',
    lessonsCount: (n: number) => `${n} ${n === 1 ? 'lesson' : 'lessons'}`,
    audioCount: (n: number) => `${n} audio`,
    pdfCount: (n: number) => `${n} PDF`,
    textCount: (n: number) => `${n} text`,
    scanningProgress: 'Loading lessons from shared Google Drive folder...',
    noSearchMatches: 'No lessons match your search.',
    clearSearch: 'Clear search',
    emptyDriveFolder:
      'No MP3 audio or PDF lesson files were found inside this Google Drive folder. Verify the folder is shared as "Anyone with the link" or check the folder link in Settings.',
    retryDrive: 'Retry Loading',
    backToLibrary: 'Back to Lesson Library',
    toggleGuide: 'Learning Guide',
    hideGuide: 'Hide Guide',
    audioTracks: 'Audio Tracks',
    documents: 'Documents',
    noAudioInLesson: 'No audio files found in this lesson folder.',
    noPdfInLesson: 'No PDF or text documents found in this lesson folder.',
    play: 'Play',
    pause: 'Pause',
    previousTrack: 'Previous track',
    nextTrack: 'Next track',
    rewind5: 'Back 5s',
    forward5: 'Forward 5s',
    continuousPlay: 'Auto-next',
    repeatOff: 'Repeat: Off',
    repeatOne: 'Repeat: Track',
    repeatAll: 'Repeat: Lesson',
    speed: 'Speed',
    volume: 'Volume',
    page: 'Page',
    of: 'of',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    fitWidth: 'Fit width',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    loadingPdf: 'Loading PDF...',
    pdfError: 'Could not render this PDF file.',
    modeListenRead: 'Listen & Read',
    modeShadowing: 'Shadowing',
    modeDictation: 'Dictation',
    loadingTranscript: 'Loading transcript (.srt / PDF)...',
    noTranscriptForMode:
      'No matching .srt subtitle or readable PDF transcript was found for this audio track.',
    noTranscriptForTrack:
      'No matching .srt file was found for this audio track yet. Upload a .srt file with the same name as the MP3 or switch to another track.',
    transcriptSourceLabel: (name: string, type: 'srt' | 'pdf' | 'text', count: number) =>
      `${type.toUpperCase()} · ${name} · ${count} ${type === 'srt' ? 'cues' : 'sentences'}`,
    shadowingTitle: 'Shadowing Practice',
    shadowingSubtitle:
      'Listen to the native voice and speak along sentence by sentence.',
    audioTrackLabel: 'Audio Track',
    sentenceLabel: (current: number, total: number) =>
      `Sentence ${current} of ${total}`,
    segmentLabel: (current: number, total: number) =>
      `Segment ${current} of ${total}`,
    prevSentence: 'Previous',
    replaySentence: 'Replay',
    nextSentence: 'Next',
    loopOff: 'Loop: Off',
    loopSentence: 'Loop: Sentence',
    loopLesson: 'Loop: Lesson',
    aligningAudio: 'Aligning sentences...',
    syncOffsetLabel: 'Sync offset',
    alignHere: 'Start here',
    dictationTitle: 'Dictation Practice',
    dictationSubtitle:
      'Listen closely to each segment, type what you hear, and check against the transcript.',
    dictationNoPdfNote:
      'No matching .srt or PDF transcript was found for this track, so audio is split into short listening segments.',
    hideTranscript: 'Hide Transcript',
    showTranscript: 'Show Transcript',
    transcriptHiddenHint:
      'Transcript is hidden for pure listening practice. Click "Show Transcript" to reveal.',
    dictationPlaceholder:
      'Type what you hear here... (Press Ctrl+Enter or Cmd+Enter to check)',
    checkAnswer: 'Check Answer',
    clearAnswer: 'Clear',
    accuracyLabel: (correct: number, total: number, percent: number) =>
      `Matched ${correct}/${total} words (${percent}%)`,
    legendCorrect: 'Correct',
    legendWrong: 'Wrong',
    legendMissing: 'Missing',
    correctTranscriptLabel: 'Original Transcript',
    guideHeading: 'How To Use Effortless English Lessons',
    guideIntro:
      'Effortless English is a deep learning system by A.J. Hoge. Each lesson set contains 3–6 matching files meant to be practiced together every day for at least one full week.',
    guideCoreRuleTitle: 'The Golden Rule: One Lesson Set Every Day for 1+ Week',
    guideCoreRuleBody:
      'Do not rush through many lessons. Listen to all files in ONE lesson set every day for at least 7 days (or 4–10 weeks if difficult) until understanding becomes instant and automatic.',
    guideOrderTitle: 'Suggested Daily Lesson Order',
    guideOrderSubtitle:
      'Follow this sequence each day using the same lesson set.',
    guideMiniStoryTitle: 'How to Master Mini-Story (Most Important Lesson)',
    guideMiniStorySubtitle:
      'Speed is your goal — short, fast answers matter far more than perfection. Use Pause at first if needed.',
    guideFilesTitle: 'What Is Inside Each Lesson Set',
    guideFilesSubtitle:
      'Every file in a set plays a specific role in deep acquisition.',
    guideScheduleTitle: 'Recommended Learning Schedule & Mindset',
    guideScheduleSubtitle:
      'Go slowly, stay relaxed, and let repetition build automatic fluency.',
    guideCompactMiniStoryHeading: 'Mini-Story 3-Rule Drill',
    guideCompactGoalText:
      'Goal: 1–2 hrs/day · Listen to every file 2x+ daily · Stay on 1 set for 7+ days.',
    stepChecklistHint: 'Daily order checklist for this lesson set:',
    resetSteps: 'Reset checklist',
    settingsHeading: 'Settings',
    settingsIntro:
      'Manage the shared Google Drive folder source, playback defaults, and display preferences.',
    driveCardTitle: 'Google Drive Source (Public Share)',
    driveFolderLabel: 'Shared Google Drive Folder Link or ID',
    driveFolderHelp:
      'Uses the public shared Google Drive folder link without requiring users to sign in. Make sure the Drive folder sharing setting is "Anyone with the link".',
    saveAndReload: 'Save & Reload Library',
    resetDefaultDrive: 'Reset Default Link',
    invalidDriveLink: 'Please enter a valid Google Drive folder link or folder ID.',
    playbackCardTitle: 'Audio Playback Defaults',
    defaultSpeedLabel: 'Default Playback Speed',
    continuousPlayLabel: 'Continuous Playback',
    continuousPlayDesc:
      'Automatically advance to the next audio track when one finishes.',
    defaultRepeatLabel: 'Default Repeat Mode',
    appearanceCardTitle: 'Appearance & Language',
    themeLabel: 'Workspace Theme',
    themeLight: 'Light Neutral',
    themeDark: 'Dark Navy',
    languageLabel: 'Interface Language',
  },
  vi: {
    brandTitle: 'Effortless English',
    brandSubtitle: 'Lesson Library',
    navLibrary: 'Lesson Library',
    navGuide: 'Learning Guide',
    navSettings: 'Settings',
    libraryKicker: 'Không gian học cá nhân',
    librarySubtitle: (total: number, curricula: number) =>
      `Tổng ${total} bài học thuộc ${curricula} bộ giáo trình`,
    driveSection: 'Thư viện Google Drive',
    syncDrive: 'Làm mới thư viện',
    syncingDrive: 'Đang tải bài học...',
    searchPlaceholder: 'Tìm kiếm bài học, giáo trình hoặc tên file...',
    allCollections: 'Tất cả giáo trình',
    lessonsCount: (n: number) => `${n} bài học`,
    audioCount: (n: number) => `${n} audio`,
    pdfCount: (n: number) => `${n} PDF`,
    textCount: (n: number) => `${n} văn bản`,
    scanningProgress: 'Đang tải danh sách bài học từ thư mục Google Drive công khai...',
    noSearchMatches: 'Không tìm thấy bài học phù hợp.',
    clearSearch: 'Xóa bộ lọc',
    emptyDriveFolder:
      'Không tìm thấy file MP3 hoặc PDF nào trong thư mục Google Drive này. Hãy đảm bảo thư mục đang bật chia sẻ "Bất kỳ ai có đường liên kết" hoặc kiểm tra lại link trong Settings.',
    retryDrive: 'Thử tải lại',
    backToLibrary: 'Quay lại Lesson Library',
    toggleGuide: 'Learning Guide',
    hideGuide: 'Ẩn hướng dẫn',
    audioTracks: 'Danh sách Audio',
    documents: 'Tài liệu đọc (PDF / Text)',
    noAudioInLesson: 'Không có file audio trong thư mục bài học này.',
    noPdfInLesson: 'Không có tài liệu PDF hoặc văn bản trong bài học này.',
    play: 'Phát',
    pause: 'Tạm dừng',
    previousTrack: 'Bài trước',
    nextTrack: 'Bài tiếp',
    rewind5: 'Lùi 5 giây',
    forward5: 'Tới 5 giây',
    continuousPlay: 'Phát nối tiếp',
    repeatOff: 'Lặp: Tắt',
    repeatOne: 'Lặp: 1 bài',
    repeatAll: 'Lặp: Cả bài học',
    speed: 'Tốc độ',
    volume: 'Âm lượng',
    page: 'Trang',
    of: '/',
    zoomOut: 'Thu nhỏ',
    zoomIn: 'Phóng to',
    fitWidth: 'Vừa chiều ngang',
    fullscreen: 'Toàn màn hình',
    exitFullscreen: 'Thoát toàn màn hình',
    loadingPdf: 'Đang tải PDF...',
    pdfError: 'Không thể hiển thị file PDF này.',
    modeListenRead: 'Nghe & Đọc',
    modeShadowing: 'Shadowing',
    modeDictation: 'Dictation',
    loadingTranscript: 'Đang tải transcript (.srt / PDF)...',
    noTranscriptForMode:
      'Không tìm thấy file .srt hoặc tài liệu PDF đọc được cho track audio này.',
    noTranscriptForTrack:
      'Track này chưa có file .srt tương ứng. Hãy thêm file .srt cùng tên với file MP3 hoặc chuyển sang track khác.',
    transcriptSourceLabel: (name: string, type: 'srt' | 'pdf' | 'text', count: number) =>
      `${type.toUpperCase()} · ${name} · ${count} ${type === 'srt' ? 'đoạn phụ đề' : 'câu'}`,
    shadowingTitle: 'Luyện nói nhại (Shadowing)',
    shadowingSubtitle:
      'Nghe giọng đọc gốc và luyện nói nhại đuổi theo từng câu.',
    audioTrackLabel: 'Chọn file Audio',
    sentenceLabel: (current: number, total: number) =>
      `Câu ${current} / ${total}`,
    segmentLabel: (current: number, total: number) =>
      `Đoạn ${current} / ${total}`,
    prevSentence: 'Câu trước',
    replaySentence: 'Nghe lại',
    nextSentence: 'Câu tiếp',
    loopOff: 'Lặp: Tắt',
    loopSentence: 'Lặp: 1 câu',
    loopLesson: 'Lặp: Cả bài',
    aligningAudio: 'Đang căn khớp câu...',
    syncOffsetLabel: 'Chỉnh lệch giây',
    alignHere: 'Bắt đầu từ đây',
    dictationTitle: 'Nghe chép chính tả (Dictation)',
    dictationSubtitle:
      'Nghe kỹ từng đoạn, gõ lại nội dung bạn nghe được và đối chiếu với bản gốc.',
    dictationNoPdfNote:
      'Track này chưa có file .srt (hoặc PDF) tương ứng nên audio được chia thành các đoạn ngắn để bạn luyện nghe.',
    hideTranscript: 'Ẩn Transcript',
    showTranscript: 'Hiện Transcript',
    transcriptHiddenHint:
      'Transcript đang được ẩn để bạn tự luyện nghe. Nhấn "Hiện Transcript" nếu muốn xem gợi ý.',
    dictationPlaceholder:
      'Nhập nội dung bạn nghe được vào đây... (Nhấn Ctrl+Enter để kiểm tra nhanh)',
    checkAnswer: 'Kiểm tra',
    clearAnswer: 'Xóa',
    accuracyLabel: (correct: number, total: number, percent: number) =>
      `Khớp ${correct}/${total} từ (${percent}%)`,
    legendCorrect: 'Đúng',
    legendWrong: 'Sai / Dư',
    legendMissing: 'Thiếu',
    correctTranscriptLabel: 'Đáp án gốc',
    guideHeading: 'Hướng dẫn học Effortless English',
    guideIntro:
      'Effortless English là phương pháp học sâu (Deep Learning) của A.J. Hoge. Mỗi bộ bài học gồm 3–6 file cùng chủ đề được thiết kế để luyện tập cùng nhau mỗi ngày trong ít nhất 1 tuần.',
    guideCoreRuleTitle: 'Nguyên tắc vàng: 1 bộ bài mỗi ngày trong ít nhất 1 tuần',
    guideCoreRuleBody:
      'Không nhảy cóc nhiều bài. Hãy nghe toàn bộ các file trong CÙNG 1 bộ bài mỗi ngày suốt tối thiểu 7 ngày (hoặc 4–10 tuần nếu bài khó) cho đến khi hiểu hoàn toàn tự động.',
    guideOrderTitle: 'Thứ tự học gợi ý mỗi ngày (trên cùng 1 bộ bài)',
    guideOrderSubtitle:
      'Thực hiện lần lượt 6 bước sau mỗi ngày với cùng một bộ bài học.',
    guideMiniStoryTitle: 'Cách luyện Mini-Story (Bài quan trọng nhất)',
    guideMiniStorySubtitle:
      'Tốc độ là mục tiêu số 1 — trả lời ngắn, thật nhanh quan trọng hơn nói đúng ngữ pháp. Ban đầu có thể bấm Pause sau mỗi câu hỏi.',
    guideFilesTitle: 'Các loại tài liệu trong một bộ bài & cách dùng',
    guideFilesSubtitle:
      'Mỗi file trong thư mục bài học đảm nhận một vai trò riêng giúp ghi nhớ sâu tự nhiên.',
    guideScheduleTitle: 'Lịch học & tâm thế luyện tập chuẩn A.J. Hoge',
    guideScheduleSubtitle:
      'Đi chậm, giữ tâm lý thư giãn và để sự lặp lại tạo nên phản xạ nói tự động.',
    guideCompactMiniStoryHeading: '3 phản xạ khi nghe Mini-Story',
    guideCompactGoalText:
      'Mục tiêu: 1–2 giờ/ngày · Nghe mỗi file 2+ lần/ngày · Học 1 bộ tối thiểu 7 ngày.',
    stepChecklistHint: 'Đánh dấu thứ tự luyện tập hàng ngày cho bộ bài này:',
    resetSteps: 'Đặt lại tiến độ',
    settingsHeading: 'Cài đặt',
    settingsIntro:
      'Quản lý link thư mục Google Drive công khai, thông số phát audio mặc định và giao diện.',
    driveCardTitle: 'Nguồn dữ liệu Google Drive (Chia sẻ công khai)',
    driveFolderLabel: 'Link hoặc ID thư mục Google Drive',
    driveFolderHelp:
      'Đọc trực tiếp từ thư mục Google Drive chia sẻ công khai mà không cần người học đăng nhập tài khoản Google. Đảm bảo thư mục Drive đã bật quyền "Anyone with the link".',
    saveAndReload: 'Lưu & Tải lại thư viện',
    resetDefaultDrive: 'Khôi phục link mặc định',
    invalidDriveLink: 'Vui lòng nhập đúng link hoặc ID thư mục Google Drive.',
    playbackCardTitle: 'Mặc định phát Audio',
    defaultSpeedLabel: 'Tốc độ phát mặc định',
    continuousPlayLabel: 'Phát liên tục các track',
    continuousPlayDesc:
      'Tự động chuyển sang file audio tiếp theo trong bài học khi kết thúc.',
    defaultRepeatLabel: 'Chế độ lặp mặc định',
    appearanceCardTitle: 'Giao diện & Ngôn ngữ',
    themeLabel: 'Chế độ hiển thị',
    themeLight: 'Sáng (Nền trung tính)',
    themeDark: 'Tối (Dark Navy)',
    languageLabel: 'Ngôn ngữ giao diện',
  },
};
