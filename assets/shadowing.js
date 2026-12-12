/* assets/shadowing.js — Luyện nói shadowing: nghe mẫu, ghi âm giọng mình,
   nghe so sánh A/B. Vanilla JS, không thư viện, không gửi dữ liệu đi đâu:
   bản ghi âm chỉ nằm trong bộ nhớ của trang (object URL), đóng trang là mất,
   không tải lên máy chủ và không có điểm AI chấm phát âm.
   Trang cần có <div id="shadowing-app"></div> và nạp file này (defer).
   Audio mẫu + lời thoại lấy từ tai-lieu/{a2,b1,c1}/ (audio + scripts) sẵn có
   trên trang; lời thoại chép nguyên văn từ file script của từng clip. */
(function () {
  'use strict';

  var ZALO_URL = 'https://zalo.me/0902821991';

  /* 12 bài: A2 hội thoại ngắn (~21–26 giây), B1/C1 bài nghe của bài học
     (~1:52–2:29) — với B1/C1 hãy luyện từng đoạn 3–4 câu: nghe một câu,
     bấm tạm dừng, nói theo, rồi ghi âm đoạn đó để so sánh. */
  var EXERCISES = [
  {
    "id": "a2-everyday",
    "level": "A2",
    "title": "Everyday English — Tiếng Anh hằng ngày",
    "audio": "/tai-lieu/a2/audio/everyday-english-dialogue.mp3",
    "seconds": 26.0,
    "tip": "Câu hỏi thói quen hằng ngày: giữ nhịp đều, nhấn vào giờ giấc (six o'clock, half past six) và đừng bỏ âm cuối của gets up / breakfast.",
    "transcript": "Anna: What time do you usually get up, Minh?\nMinh: I usually get up at six o'clock. What about you?\nAnna: I get up at half past six. Then I brush my teeth and have breakfast.\nMinh: What do you have for breakfast?\nAnna: I usually have bread and eggs. Then I go to school at seven.\nMinh: I go to work at eight. In the evening, I watch TV and read books.\nAnna: That sounds nice! I usually go to bed at ten o'clock."
  },
  {
    "id": "a2-mua-sam",
    "level": "A2",
    "title": "Đi mua sắm và hỏi giá",
    "audio": "/tai-lieu/a2/audio/mua-sam-hoi-gia-dialogue.mp3",
    "seconds": 21.3,
    "tip": "Mẫu câu mua sắm: lên giọng cuối câu hỏi How much is this shirt? và nói rõ số tiền 150,000 / 100,000 dong.",
    "transcript": "Seller: Hello! Can I help you?\nLan: Yes, please. How much is this shirt?\nSeller: It is 150,000 dong.\nLan: That is a bit expensive. Do you have a cheaper one?\nSeller: Yes. This blue shirt is 100,000 dong.\nLan: I like it. Can I try it on?\nSeller: Of course. The fitting room is over there."
  },
  {
    "id": "a2-suc-khoe",
    "level": "A2",
    "title": "Sức khỏe và cơ thể — đi khám bệnh",
    "audio": "/tai-lieu/a2/audio/suc-khoe-va-co-the-dialogue.mp3",
    "seconds": 20.8,
    "tip": "Nói triệu chứng và lời khuyên should / shouldn't: nhấn should, đọc rõ âm cuối của headache, fever, tired.",
    "transcript": "Doctor: What's the matter, Minh?\nMinh: I have a headache and a cold.\nDoctor: Do you have a fever?\nMinh: Yes, I do. I feel very tired.\nDoctor: You should stay at home and drink a lot of water.\nMinh: Should I take any medicine?\nDoctor: Yes, take this medicine three times a day. And you shouldn't go to work today.\nMinh: Thank you, doctor."
  },
  {
    "id": "a2-du-lich",
    "level": "A2",
    "title": "Du lịch và kỳ nghỉ — đi Đà Nẵng",
    "audio": "/tai-lieu/a2/audio/du-lich-va-ky-nghi-dialogue.mp3",
    "seconds": 25.8,
    "tip": "Phân biệt going to (kế hoạch) với quá khứ visited / swam: giữ nguyên cụm going to travel, going to stay thành một nhịp.",
    "transcript": "Anna: What are you going to do this summer, Minh?\nMinh: I am going to travel to Da Nang with my family.\nAnna: How are you going to travel there?\nMinh: We are going to travel by train. The journey takes about 16 hours.\nAnna: Where are you going to stay?\nMinh: We are going to stay at a hotel near the beach.\nAnna: What did you do in Da Nang last year?\nMinh: We visited the mountains and swam in the sea. It was wonderful!"
  },
  {
    "id": "b1-01",
    "level": "B1",
    "title": "Bài 1: Bài Giảng Trên Núi",
    "audio": "/tai-lieu/b1/audio/b1-lesson-01-listening.mp3",
    "seconds": 149.4,
    "tip": "Câu song song Blessed are…: giữ cùng một nhịp và ngữ điệu cho mỗi câu, ngắt hơi ở dấu phẩy.",
    "transcript": "Narrator: One day, Jesus went up on a mountainside and sat down. His disciples came to him, and he began to teach them. These words are called the Sermon on the Mount, and people have listened to them for two thousand years.\nNarrator: Jesus said, Blessed are the poor in spirit, for theirs is the kingdom of heaven. Blessed are those who mourn, for they will be comforted. Blessed are the meek, for they will inherit the earth. Blessed are those who hunger and thirst for righteousness, for they will be filled.\nNarrator: Jesus also said, You are the salt of the earth. You are the light of the world. Let your light shine before others, so that they may see your good works and give glory to your Father in heaven.\nNarrator: He taught his disciples to pray: Our Father in heaven, hallowed be your name. Your kingdom come, your will be done, on earth as it is in heaven. Give us today our daily bread. And forgive us our debts, as we also have forgiven our debtors.\nNarrator: And he said, Do not store up for yourselves treasures on earth. Store up for yourselves treasures in heaven, for where your treasure is, there your heart will be also.\nFriend: That was beautiful. But I have a question. Jesus says, Blessed are the meek. What does meek mean? Is it the same as weak?\nNarrator: Good question. No, meek does not mean weak. A meek person is gentle and patient. They do not fight for their own rights. They trust God to defend them. Moses was a meek man, and Jesus himself was meek, but nobody would call them weak.\nFriend: I see. And what about blessed? Does it mean happy?\nNarrator: It is deeper than happy. Blessed means God is pleased with you, and you have His favor. A blessed person may suffer, but they have peace, because God is with them.\nFriend: I have already read the Beatitudes twice this week, and I still have so many questions. Have you ever memorized them?\nNarrator: Not yet, but I have studied them for many years. Let us read them together again this evening. We can learn one verse each day."
  },
  {
    "id": "b1-02",
    "level": "B1",
    "title": "Bài 2: Cuộc Đời Đa-vít",
    "audio": "/tai-lieu/b1/audio/b1-lesson-02-listening.mp3",
    "seconds": 138.0,
    "tip": "Kể chuyện quá khứ: đọc rõ đuôi -ed (looked, anointed, faced) và nhấn tên riêng David, Samuel, Goliath.",
    "transcript": "Narrator: Long ago, in the land of Israel, there was a young shepherd named David. He was the youngest of eight sons, and his job was to look after his father's sheep in the fields near Bethlehem.\n\nNarrator: One day, the prophet Samuel came to Bethlehem. God had told Samuel to anoint a new king, and Samuel had already looked at David's seven older brothers. But God had chosen David, the youngest, the shepherd boy. Samuel took his horn of oil and anointed David, and the Spirit of the Lord came upon him.\n\nNarrator: Later, the army of Israel faced a giant named Goliath. For forty days, Goliath had shouted his challenge, and no soldier had dared to fight him. But David said, I will go and fight him. The Lord who saved me from the lion and the bear will save me from this giant.\n\nNarrator: David took his sling and five smooth stones. He ran toward Goliath, and with one stone he struck the giant down. Israel had waited for a hero, and God had given them a shepherd boy with a brave heart.\n\nFriend: That is a wonderful story. But David was not perfect, was he?\n\nNarrator: No, he was not. Many years later, David sinned. He had taken another man's wife, and he had tried to hide his sin. But God sent the prophet Nathan to speak to him, and David repented.\n\nFriend: What did David say to God?\n\nNarrator: He prayed the words of Psalm 51: Create in me a clean heart, O God, and renew a right spirit within me. David knew that God is full of mercy, and he asked God to forgive him and make his heart clean again.\n\nFriend: So David was a man after God's own heart, not because he never sinned, but because he repented?\n\nNarrator: Exactly. When we sin, we can do the same. We can come to God, confess our sins, and trust in His mercy. God had already promised to forgive all who repent and turn to Him."
  },
  {
    "id": "b1-06",
    "level": "B1",
    "title": "Bài 6: Các Dụ Ngôn Về Nước Thiên Đàng",
    "audio": "/tai-lieu/b1/audio/b1-lesson-06-listening.mp3",
    "seconds": 141.6,
    "tip": "Liệt kê dài (path, rocky ground, thorns, good soil): lên giọng nhẹ ở mỗi mục, xuống giọng ở mục cuối.",
    "transcript": "Narrator: Jesus often taught the people with parables, short stories that show what the kingdom of heaven is like. One day, he told them the parable of the sower. A sower went out to sow his seed. Some seed fell along the path, and the birds came and ate it. Other seed fell on rocky ground, where there was not much soil. It grew up quickly, but when the sun rose, it was burned, because it had no root. Other seed fell among thorns, and the thorns grew up and choked it. But other seed fell on good soil, and it gave a harvest, some a hundred times as much, some sixty, some thirty.\nFriend: What did Jesus mean by that story?\nNarrator: Jesus said that the seed is the word of God, and the soil is the heart of the person who hears it. The good soil is the person who hears the word, understands it, and bears fruit.\nFriend: I remember another parable. Jesus said that the kingdom of heaven is like a grain of mustard seed. It is the smallest of all seeds, but when it grows, it becomes the largest of all the garden plants.\nNarrator: Yes, and he also said that the kingdom of heaven is like treasure hidden in a field. When a man found it, he sold all that he had, and he bought that field. And he said that it is like a merchant who found one pearl of great value, and sold everything to buy it.\nFriend: And what about the talents? My teacher told us that a master gave his servants five talents, two talents, and one talent.\nNarrator: That is right. The master said that he would return, and he asked his servants to use his money well. The faithful servants worked hard, and they doubled what they had been given. The master was pleased, and he said, Well done, good and faithful servant.\nFriend: So the kingdom is worth everything, and God asks us to be ready and faithful.\nNarrator: Exactly. Jesus said that we must watch and be ready, because we do not know the day or the hour.\nFriend: I love that invitation. I want to share it with my friend this week.\nNarrator: That is a wonderful idea. Tell your friend that he is invited to come to God."
  },
  {
    "id": "b1-08",
    "level": "B1",
    "title": "Bài 8: Cầu Nguyện Và Thờ Phượng",
    "audio": "/tai-lieu/b1/audio/b1-lesson-08-listening.mp3",
    "seconds": 141.1,
    "tip": "Câu hỏi trong lời thoại trực tiếp: đổi giọng khi vào câu trích, nhấn living water và eternal life.",
    "transcript": "Narrator: One day, Jesus sat beside a well in Samaria, and a woman came to draw water. Jesus asked her for a drink, and then he told her about living water, water that gives eternal life. The woman was surprised. She asked Jesus a question about worship. \"Our fathers worshiped on this mountain,\" she said, \"but you say that in Jerusalem is the place where people ought to worship.\" Jesus answered her with words that changed everything. He said, \"The hour is coming when the true worshipers will worship the Father in spirit and truth, for the Father is seeking such people to worship him. God is spirit, and those who worship him must worship in spirit and truth.\"\nFriend: That is a wonderful story. But what does it mean to worship in spirit and truth?\nNarrator: To worship in spirit means to worship with a sincere heart, not just with words. To worship in truth means to worship God as he really is, not as we imagine him. We should come to God with a humble heart, and we ought to pray every day. We must remember that God is holy, and we must not worship him in a careless way.\nFriend: I want to worship God in the right way, but I do not know how to begin. What should I do first?\nNarrator: You could begin with a simple prayer. You might say, \"Lord, I come to worship you. You are holy, and I am small.\" You should thank God for his goodness, and you ought to confess your sins honestly. God might answer your prayer in a way you do not expect, but he always hears you.\nFriend: Could you please pray with me now?\nNarrator: Of course. Let us bow down and pray together. Lord, we come to worship you in spirit and truth. Help us to be sincere and humble. Teach us to pray every day. In Jesus' name, Amen.\nFriend: Thank you. I will pray every morning this week, and I will tell my sister about the living water.\nNarrator: That is a wonderful plan. Remember the words of Psalm 95: \"Oh come, let us worship and bow down; let us kneel before the Lord, our Maker!\""
  },
  {
    "id": "c1-01",
    "level": "C1",
    "title": "Đàm phán trong công việc",
    "audio": "/tai-lieu/c1/audio/c1-lesson-01-listening.mp3",
    "seconds": 122.7,
    "tip": "Ngữ điệu đàm phán điềm tĩnh: nói chậm ở câu chốt, nhấn crucial role, dismiss và facts — đừng đọc nhanh dần cuối câu.",
    "transcript": "Narrator: Tuan had worked at a small design studio for three years, and for three years his salary had stayed exactly the same. He loved the work, but every month the rent took a bigger bite out of his pay. One evening, he decided it was time to raise the subject with his manager.\nNarrator: Before the meeting, Tuan prepared carefully. He listed the projects he had finished, the clients he had kept happy, and the new designer he had trained. Preparation, he believed, would play a crucial role in the conversation, because feelings are easy to dismiss, but facts are not.\nFriend: So did he simply walk in and ask for more money?\nNarrator: Not quite. First, he put forward a proposal in writing: a fifteen percent increase, or the same increase split into two steps over six months. He wanted his manager to take something into account before they even sat down: replacing a trained designer would cost the studio far more than the raise.\nFriend: That sounds like a bargaining chip.\nNarrator: Exactly. But Tuan was careful not to sound threatening. In the meeting he stayed calm and polite. His manager listened, then offered five percent. Tuan thanked her, but he stood his ground, politely, and explained why fifteen percent matched the market.\nFriend: And did they reach an agreement?\nNarrator: In the end, they agreed to meet halfway. Tuan received ten percent immediately, plus a written promise to review the rest after six months. He did not get everything he wanted, but he never had to walk away from the table, and the relationship stayed warm.\nFriend: So what conclusion should I draw from all this?\nNarrator: That a good negotiation is not a fight. You prepare your facts, you stay respectful, and you leave the room with an agreement both sides can live with.\nFriend: I think I would be too nervous to speak at all.\nNarrator: Tuan was nervous too. His hands shook under the table. Courage is not the absence of fear; it is preparation meeting fear, and speaking anyway, one calm sentence at a time."
  },
  {
    "id": "c1-02",
    "level": "C1",
    "title": "Dẫn dắt cuộc họp",
    "audio": "/tai-lieu/c1/audio/c1-lesson-02-listening.mp3",
    "seconds": 115.9,
    "tip": "Cụm họp hành set the agenda, take the floor: nói liền cụm, ngắt hơi trước mệnh đề điều kiện If your name was beside an item…",
    "transcript": "Narrator: Every Monday morning, Hanh chaired a meeting that nobody enjoyed. Twelve people, one long table, and ninety minutes of wandering talk. Decisions were rare, and the same problems returned week after week. Then Hanh read about a simple rule: a meeting without an agenda is just a conversation.\nFriend: So what did she change first?\nNarrator: She decided to set the agenda the day before, and send it to everyone on Sunday evening. Each item had a name beside it and a time limit. If your name was beside an item, you had to be ready to take the floor and present it in five minutes.\nNarrator: In the meeting itself, Hanh learned to steer the discussion gently but firmly. When two engineers began arguing about a small detail, she said, let us stick to the point, and wrote the detail on a board for later. Nobody felt silenced, because the board promised the topic would return.\nFriend: Did people accept the new rules?\nNarrator: Mostly, yes. The hardest part was keeping the meeting on track when a senior manager loved long stories. Hanh began to keep something on track by using a visible timer. When the timer rang, she smiled and asked, do we have a decision, or shall we call for a vote?\nFriend: A vote? In a work meeting?\nNarrator: Sometimes, yes. When the team could not reach a consensus on the new logo, Hanh asked for a show of hands. Seven hands rose for the blue design, and the argument ended in ten seconds. A clear decision, even an imperfect one, beat another week of debate.\nFriend: And how did the meetings end?\nNarrator: Hanh always saved the last five minutes to wrap up the meeting. She read out the decisions, named the person responsible for each task, and confirmed the deadline. The Monday meeting now lasts forty minutes, and people actually prepare for it. To chair a meeting well, she says, is to respect other people's time."
  },
  {
    "id": "c1-03",
    "level": "C1",
    "title": "Đọc số liệu và xu hướng",
    "audio": "/tai-lieu/c1/audio/c1-lesson-03-listening.mp3",
    "seconds": 111.8,
    "tip": "Đọc số liệu và xu hướng: nhấn sixty percent, steady rise, sharp fall, level off; giữ nhịp đều khi liệt kê tháng.",
    "transcript": "Narrator: When Phuc opened his small coffee shop, he trusted his feelings. A busy morning meant success, and a quiet afternoon meant trouble. Then his accountant asked a simple question: do you actually know which drinks make you money? Phuc had to admit that he did not.\nFriend: So he started looking at the numbers?\nNarrator: He did. First, he asked for a breakdown of sales by drink. The result surprised him. Sweet iced coffee and milk tea together account for almost sixty percent of everything he sells. His fancy imported beans, the ones he was proudest of, barely sold at all.\nNarrator: Next, he studied the trend across twelve months. Sales showed a steady rise from January to April, then a sharp fall in May, when a new cafe opened across the street. By July, numbers began to level off, and in August they were on the rise again.\nFriend: What was the highest point?\nNarrator: Sales peak at the end of December, during the holiday season, at almost double the May figure. But Phuc also noticed a downward trend in one area: cakes. Year on year, cake sales had fallen by twenty percent, because customers were watching their sugar.\nFriend: So what did he change?\nNarrator: He cut the slow drinks from the menu, trained his staff to make the two best sellers faster, and replaced most cakes with fruit and yogurt. In the long run, he says, the numbers did not make his decisions for him. They simply showed him where to look. Feelings tell you how the shop feels; data tells you how the shop is.\nFriend: Do you think every small shop should do this?\nNarrator: Phuc believes so. You do not need expensive software, he says. A notebook, a simple spreadsheet, and thirty honest minutes each Sunday can reveal patterns that memory alone will always hide from you."
  },
  {
    "id": "c1-04",
    "level": "C1",
    "title": "Thuyết phục và tranh luận",
    "audio": "/tai-lieu/c1/audio/c1-lesson-04-listening.mp3",
    "seconds": 114.0,
    "tip": "Lập luận hai phía: nhấn make a case, see eye to eye; xuống giọng dứt khoát ở câu kết luận của mỗi phía.",
    "transcript": "Narrator: The argument began over a simple question: should the team work from home on Fridays? Mai believed it would save everyone two hours of traffic. Duc believed the office would slowly lose its team spirit. Both of them cared about the company, but they did not see eye to eye.\nFriend: Who spoke first?\nNarrator: Mai did. She tried to make a case for the change with numbers: the team had finished every project on time during the rainy month, when many people had worked from home. It was a strong argument, and several heads nodded around the table.\nNarrator: Duc listened without interrupting. Then he said, that is a fair point, but let me play devil's advocate for a moment. If Fridays at home work so well, why did the new intern feel so lost last month? He was not attacking Mai; he was testing the idea from the other side.\nFriend: How did Mai respond?\nNarrator: She did not defend every word. Instead, she chose to weigh up the pros and cons honestly, out loud. Working from home helped experienced staff, she admitted, but new members needed people around them. It stands to reason, she said, that one rule may not fit everyone.\nNarrator: In the end, neither side had to surrender their point of view completely. The team agreed to a trial: Fridays at home for staff with more than one year of experience, and office Fridays for new members, with a review after two months.\nFriend: So nobody won?\nNarrator: Or everybody did. To counter an argument well, you first show that you understand it. When people feel heard, they can take a stance without turning colleagues into enemies. And when two people truly cannot agree, they can still agree to disagree, and keep working together.\nFriend: Did the trial actually work?\nNarrator: It did. After two months, the intern had a mentor, the senior staff saved their Fridays, and the team reviewed the results together, without a single raised voice in the room."
  }
];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtSecs(s) {
    var m = Math.floor(s / 60), r = Math.round(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function touchStreak() {
    try {
      if (window.DEProgress && window.DEProgress.touchStreak) {
        window.DEProgress.touchStreak();
      } else if (window.DEMistakes && window.DEMistakes.touchStreak) {
        window.DEMistakes.touchStreak();
      }
    } catch (e) { /* chuỗi ngày chỉ là phụ, lỗi thì bỏ qua */ }
  }

  function canRecord() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
      window.MediaRecorder);
  }

  function pickMimeType() {
    var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4',
      'audio/ogg;codecs=opus', 'audio/ogg'];
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) { return ''; }
    for (var i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported(candidates[i])) { return candidates[i]; }
    }
    return '';
  }

  function init() {
    var app = document.getElementById('shadowing-app');
    if (!app) { return; }

    var state = {
      filter: 'all',
      current: EXERCISES[0],
      recorder: null,
      stream: null,
      chunks: [],
      myUrl: null,
      timerId: null,
      startedAt: 0
    };

    app.innerHTML =
      '<div class="de-shadow-filters" role="group" aria-label="Lọc theo trình độ"></div>'
      + '<p><label for="de-shadow-picker">Chọn bài luyện</label> '
      + '<select id="de-shadow-picker"></select></p>'
      + '<div class="de-shadow-body"></div>';

    var filtersEl = app.querySelector('.de-shadow-filters');
    var picker = app.querySelector('#de-shadow-picker');
    var body = app.querySelector('.de-shadow-body');

    ['all', 'A2', 'B1', 'C1'].forEach(function (lv) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-ghost de-shadow-filter';
      b.textContent = lv === 'all' ? 'Tất cả' : lv;
      b.setAttribute('aria-pressed', lv === 'all' ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.filter = lv;
        filtersEl.querySelectorAll('.de-shadow-filter').forEach(function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        fillPicker();
      });
      filtersEl.appendChild(b);
    });

    function visibleExercises() {
      return EXERCISES.filter(function (ex) {
        return state.filter === 'all' || ex.level === state.filter;
      });
    }

    function fillPicker() {
      var list = visibleExercises();
      picker.innerHTML = list.map(function (ex) {
        return '<option value="' + esc(ex.id) + '">' + esc(ex.level) + ' — '
          + esc(ex.title) + ' (' + fmtSecs(ex.seconds) + ')</option>';
      }).join('');
      if (list.indexOf(state.current) === -1) { state.current = list[0]; }
      picker.value = state.current.id;
      renderExercise();
    }

    picker.addEventListener('change', function () {
      for (var i = 0; i < EXERCISES.length; i++) {
        if (EXERCISES[i].id === picker.value) { state.current = EXERCISES[i]; break; }
      }
      renderExercise();
    });

    function clearRecording() {
      if (state.myUrl) { URL.revokeObjectURL(state.myUrl); state.myUrl = null; }
      state.chunks = [];
    }

    function stopStream() {
      if (state.stream) {
        state.stream.getTracks().forEach(function (t) { t.stop(); });
        state.stream = null;
      }
      if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    }

    function renderExercise() {
      stopStream();
      if (state.recorder && state.recorder.state !== 'inactive') {
        try { state.recorder.stop(); } catch (e) { /* đã dừng */ }
      }
      state.recorder = null;
      clearRecording();

      var ex = state.current;
      var recordable = canRecord();
      body.innerHTML =
        '<p><span class="chip chip-new">' + esc(ex.level) + '</span> '
        + '<strong>' + esc(ex.title) + '</strong> · audio mẫu ' + fmtSecs(ex.seconds) + '</p>'
        + '<p><strong>Điểm tập trung:</strong> ' + esc(ex.tip) + '</p>'
        + '<p class="muted">Cách luyện: nghe một câu, bấm tạm dừng, nói theo đúng '
        + 'ngữ điệu và tốc độ. Bài B1/C1 dài khoảng 2 phút — luyện từng đoạn '
        + '3–4 câu một lần, đừng cố nói hết cả bài trong một lượt ghi âm.</p>'
        + '<h3>1. Nghe giọng mẫu</h3>'
        + '<p><audio class="de-shadow-model" controls preload="metadata" src="'
        + esc(ex.audio) + '"></audio></p>'
        + '<p>Tốc độ: <button type="button" class="btn btn-ghost de-shadow-speed" '
        + 'data-rate="0.75">Chậm 0,75×</button> '
        + '<button type="button" class="btn btn-ghost de-shadow-speed" '
        + 'data-rate="1">Bình thường 1×</button></p>'
        + '<details><summary><strong>Lời thoại (transcript)</strong></summary>'
        + ex.transcript.split(/\n\s*\n/).map(function (para) {
            return '<p>' + esc(para).replace(/\n/g, '<br>') + '</p>';
          }).join('')
        + '</details>'
        + '<h3>2. Ghi âm giọng của bạn</h3>'
        + (recordable
          ? '<p><button type="button" class="btn de-shadow-record">● Bắt đầu ghi âm</button> '
            + '<button type="button" class="btn btn-ghost de-shadow-stop" disabled>■ Dừng</button> '
            + '<span class="de-shadow-timer" aria-hidden="true"></span></p>'
          : '<p class="result">Trình duyệt này không hỗ trợ ghi âm trực tiếp '
            + '(thiếu MediaRecorder — thường gặp ở Safari cũ). Bạn vẫn luyện được: '
            + 'nghe audio mẫu, nói theo thành tiếng, và dùng ứng dụng ghi âm sẵn '
            + 'trên điện thoại để nghe lại giọng mình. Thử mở trang bằng Chrome '
            + 'hoặc Safari mới hơn để ghi âm ngay tại đây.</p>')
        + '<p class="de-shadow-status" role="status" aria-live="polite"></p>'
        + '<div class="de-shadow-mine" hidden>'
        + '<h3>3. Nghe lại và so sánh A/B</h3>'
        + '<p><audio class="de-shadow-my-audio" controls></audio></p>'
        + '<p><button type="button" class="btn btn-ghost de-shadow-ab-model">A — Nghe giọng mẫu</button> '
        + '<button type="button" class="btn btn-ghost de-shadow-ab-mine">B — Nghe giọng của tôi</button></p>'
        + '<p class="muted">Tự nghe và so: chỗ nào bạn ngập ngừng, bỏ âm cuối, '
        + 'hay nhấn trọng âm khác giọng mẫu? Sửa một điểm mỗi lần rồi ghi âm lại.</p>'
        + '<p><a class="btn btn-ghost de-shadow-download" download="luyen-noi-shadowing.webm">Tải bản ghi âm về máy</a></p>'
        + '</div>'
        + '<p class="result"><strong>Nói thật:</strong> trang này không chấm điểm '
        + 'phát âm bằng AI. Bản ghi âm chỉ nằm trên thiết bị của bạn, không được '
        + 'tải lên máy chủ; đóng trang là mất. Muốn giáo viên nghe và sửa thật, '
        + 'hãy tải bản ghi về rồi gửi qua Zalo.</p>'
        + '<p><a class="btn btn-highlight" href="' + ZALO_URL + '" target="_blank" '
        + 'rel="noopener">Gửi David qua Zalo để sửa</a></p>';

      var model = body.querySelector('.de-shadow-model');
      var status = body.querySelector('.de-shadow-status');
      var mineBox = body.querySelector('.de-shadow-mine');
      var myAudio = body.querySelector('.de-shadow-my-audio');
      var download = body.querySelector('.de-shadow-download');

      body.querySelectorAll('.de-shadow-speed').forEach(function (btn) {
        btn.addEventListener('click', function () {
          model.playbackRate = parseFloat(btn.getAttribute('data-rate')) || 1;
          status.textContent = 'Tốc độ audio mẫu: '
            + btn.getAttribute('data-rate').replace('.', ',') + '×';
        });
      });

      body.querySelector('.de-shadow-ab-model').addEventListener('click', function () {
        myAudio.pause();
        model.currentTime = 0;
        model.play();
      });
      body.querySelector('.de-shadow-ab-mine').addEventListener('click', function () {
        model.pause();
        myAudio.currentTime = 0;
        myAudio.play();
      });

      if (!recordable) { return; }
      var recordBtn = body.querySelector('.de-shadow-record');
      var stopBtn = body.querySelector('.de-shadow-stop');
      var timerEl = body.querySelector('.de-shadow-timer');

      recordBtn.addEventListener('click', function () {
        model.pause();
        status.textContent = 'Đang xin quyền dùng micro…';
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          state.stream = stream;
          clearRecording();
          mineBox.hidden = true;
          var mime = pickMimeType();
          try {
            state.recorder = mime
              ? new MediaRecorder(stream, { mimeType: mime })
              : new MediaRecorder(stream);
          } catch (e) {
            state.recorder = new MediaRecorder(stream);
          }
          state.recorder.addEventListener('dataavailable', function (ev) {
            if (ev.data && ev.data.size) { state.chunks.push(ev.data); }
          });
          state.recorder.addEventListener('stop', function () {
            stopStream();
            recordBtn.disabled = false;
            stopBtn.disabled = true;
            timerEl.textContent = '';
            if (!state.chunks.length) {
              status.textContent = 'Bản ghi trống — hãy thử ghi lại, nói gần micro hơn.';
              return;
            }
            var type = state.recorder.mimeType || mime || 'audio/webm';
            var blob = new Blob(state.chunks, { type: type });
            clearRecording();
            state.myUrl = URL.createObjectURL(blob);
            myAudio.src = state.myUrl;
            download.href = state.myUrl;
            download.setAttribute('download', 'luyen-noi-' + ex.id
              + (type.indexOf('mp4') !== -1 ? '.m4a' : '.webm'));
            mineBox.hidden = false;
            status.textContent = 'Đã ghi xong. Nghe lại ở mục 3 và so sánh A/B với giọng mẫu.';
            touchStreak();
          });
          state.recorder.start();
          state.startedAt = Date.now();
          recordBtn.disabled = true;
          stopBtn.disabled = false;
          status.textContent = 'Đang ghi âm… nói theo lời thoại, xong bấm Dừng.';
          timerEl.textContent = '0:00';
          state.timerId = setInterval(function () {
            timerEl.textContent = fmtSecs((Date.now() - state.startedAt) / 1000);
          }, 500);
        }).catch(function (err) {
          stopStream();
          if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
            status.textContent = 'Bạn chưa cho phép dùng micro nên chưa ghi âm được. '
              + 'Hãy bấm biểu tượng khóa/micro trên thanh địa chỉ của trình duyệt, '
              + 'cho phép micro cho trang này rồi thử lại. Trong lúc chờ, bạn vẫn '
              + 'nghe audio mẫu và nói theo thành tiếng được.';
          } else if (err && err.name === 'NotFoundError') {
            status.textContent = 'Không tìm thấy micro trên thiết bị này. Bạn vẫn '
              + 'nghe audio mẫu và nói theo thành tiếng được; muốn ghi âm hãy cắm '
              + 'tai nghe có micro hoặc mở trang trên điện thoại.';
          } else {
            status.textContent = 'Không mở được micro (' + (err && err.name ? err.name : 'lỗi không rõ')
              + '). Bạn vẫn nghe audio mẫu và nói theo thành tiếng được.';
          }
        });
      });

      stopBtn.addEventListener('click', function () {
        if (state.recorder && state.recorder.state !== 'inactive') {
          state.recorder.stop();
        }
      });
    }

    fillPicker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
