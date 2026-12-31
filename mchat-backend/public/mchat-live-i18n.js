/* MLive: все тексты интерфейса и реплики приведения на языках Mchat: ru, en, es, tr, zh. Порядок в массиве: [ru, en, es, tr, zh]. */
(function (root) {
  'use strict';
  const S = {
    /* ── вход ── */
    gate_title: ['Добро пожаловать в MLive', 'Welcome to MLive', 'Bienvenido a MLive', 'MLive’a hoş geldin', '欢迎来到 MLive'],
    gate_sub: ['Придумай ник — так тебя увидят в эфирах. Он привязан к твоему аккаунту Mchat.', 'Pick a nickname — that is how people see you in streams. It is linked to your Mchat account.', 'Elige un apodo: así te verán en los directos. Está vinculado a tu cuenta de Mchat.', 'Bir takma ad seç: yayınlarda seni böyle görürler. Mchat hesabına bağlıdır.', '起一个昵称，直播间里大家会这样看到你。它绑定在你的 Mchat 账号上。'],
    nick_ph: ['Твой ник', 'Your nickname', 'Tu apodo', 'Takma adın', '你的昵称'],
    nick_hint: ['3–20 символов: буквы, цифры, _ и .', '3–20 characters: letters, digits, _ and .', '3–20 caracteres: letras, números, _ y .', '3–20 karakter: harf, rakam, _ ve .', '3–20 个字符：字母、数字、_ 和 .'],
    who_are_you: ['Кто ты?', 'Who are you?', '¿Quién eres?', 'Sen kimsin?', '你是谁？'],
    viewer: ['Зритель', 'Viewer', 'Espectador', 'İzleyici', '观众'],
    viewer_d: ['Смотрю эфиры, лайкаю и пишу в чат', 'I watch streams, like and chat', 'Veo directos, doy me gusta y chateo', 'Yayın izler, beğenir ve sohbet ederim', '看直播、点赞、聊天'],
    streamer: ['Стример', 'Streamer', 'Streamer', 'Yayıncı', '主播'],
    streamer_d: ['Веду эфиры и смотрю аналитику', 'I go live and track analytics', 'Hago directos y veo estadísticas', 'Yayın açar, istatistiklere bakarım', '开直播、查看数据分析'],
    enter: ['Войти', 'Enter', 'Entrar', 'Giriş', '进入'],
    my_accounts: ['Мои аккаунты MLive', 'My MLive accounts', 'Mis cuentas de MLive', 'MLive hesaplarım', '我的 MLive 账号'],
    enter_as: ['Войти как', 'Sign in as', 'Entrar como', 'Şu hesapla gir:', '以此账号进入'],
    new_nick: ['Новый ник', 'New nickname', 'Nuevo apodo', 'Yeni takma ad', '新昵称'],
    create_enter: ['Создать и войти', 'Create and enter', 'Crear y entrar', 'Oluştur ve gir', '创建并进入'],
    /* ── главная ── */
    tab_watch: ['Эфиры', 'Streams', 'Directos', 'Yayınlar', '直播'],
    tab_studio: ['Студия', 'Studio', 'Estudio', 'Stüdyo', '工作室'],
    tab_stats: ['Аналитика', 'Analytics', 'Estadísticas', 'Analiz', '数据'],
    live_now: ['Сейчас в эфире', 'Live now', 'En directo ahora', 'Şu an canlı', '正在直播'],
    nobody_live: ['Пока никто не в эфире', 'Nobody is live yet', 'Nadie está en directo todavía', 'Henüz canlı yayın yok', '暂时没有人在直播'],
    nobody_live_d: ['Загляни чуть позже или стань первым стримером', 'Come back later or be the first streamer', 'Vuelve más tarde o sé el primer streamer', 'Biraz sonra uğra ya da ilk yayıncı sen ol', '稍后再来，或者成为第一位主播'],
    following_badge: ['Подписка', 'Following', 'Siguiendo', 'Takipte', '已关注'],
    watching: ['смотрят', 'watching', 'viendo', 'izliyor', '人在看'],
    refresh: ['Обновить', 'Refresh', 'Actualizar', 'Yenile', '刷新'],
    go_live_big: ['Начать эфир', 'Go live', 'Iniciar directo', 'Yayın başlat', '开始直播'],
    back_to_my_live: ['Мой эфир идёт — вернуться', 'My stream is live — go back', 'Mi directo está activo: volver', 'Yayınım sürüyor — geri dön', '我的直播进行中 · 返回'],
    /* ── просмотр ── */
    subscribe: ['Подписаться', 'Subscribe', 'Suscribirse', 'Abone ol', '关注'],
    subscribed: ['Вы подписаны', 'Subscribed', 'Suscrito', 'Abonesin', '已关注'],
    subscribers: ['подписчиков', 'subscribers', 'suscriptores', 'abone', '关注者'],
    say_something: ['Написать сообщение…', 'Say something…', 'Escribe un mensaje…', 'Bir mesaj yaz…', '说点什么…'],
    send: ['Отправить', 'Send', 'Enviar', 'Gönder', '发送'],
    tap_to_like: ['Нажимай на экран — это лайк', 'Tap the screen to like', 'Toca la pantalla para dar me gusta', 'Beğenmek için ekrana dokun', '点击屏幕即可点赞'],
    connecting: ['Подключаемся к эфиру…', 'Connecting to the stream…', 'Conectando con el directo…', 'Yayına bağlanılıyor…', '正在连接直播…'],
    waiting_video: ['Ждём картинку стримера…', 'Waiting for the streamer’s video…', 'Esperando el vídeo del streamer…', 'Yayıncının görüntüsü bekleniyor…', '等待主播画面…'],
    host_paused: ['Стример на секунду пропал. Подождём…', 'The streamer dropped for a moment. Hang on…', 'El streamer se ha ido un momento. Espera…', 'Yayıncı bir an koptu. Bekle…', '主播暂时离线，请稍等…'],
    unmute: ['Включить звук', 'Turn sound on', 'Activar sonido', 'Sesi aç', '开启声音'],
    stream_ended: ['Эфир завершён', 'The stream has ended', 'El directo ha terminado', 'Yayın sona erdi', '直播已结束'],
    to_streams: ['К эфирам', 'Back to streams', 'Volver a los directos', 'Yayınlara dön', '返回直播列表'],
    is_live_now: ['в эфире', 'is live', 'en directo', 'canlı yayında', '正在直播'],
    /* ── студия ── */
    studio_title: ['Студия', 'Studio', 'Estudio', 'Stüdyo', '工作室'],
    title_ph: ['О чём эфир?', 'What is the stream about?', '¿De qué trata el directo?', 'Yayın ne hakkında?', '直播主题是什么？'],
    camera: ['Камера', 'Camera', 'Cámara', 'Kamera', '摄像头'],
    mic: ['Микрофон', 'Microphone', 'Micrófono', 'Mikrofon', '麦克风'],
    flip: ['Перевернуть', 'Flip', 'Girar', 'Çevir', '翻转'],
    go_live: ['Выйти в эфир', 'Go live', 'Salir en directo', 'Canlı yayına çık', '开始直播'],
    on_air: ['В ЭФИРЕ', 'LIVE', 'EN DIRECTO', 'CANLI', '直播中'],
    end_stream: ['Завершить', 'End', 'Terminar', 'Bitir', '结束'],
    end_confirm: ['Завершить эфир?', 'End the stream?', '¿Terminar el directo?', 'Yayın bitirilsin mi?', '结束直播？'],
    end_confirm_d: ['Зрители увидят, что эфир закончился. Итоги сохранятся в аналитике.', 'Viewers will see that the stream ended. The results are saved in analytics.', 'Los espectadores verán que terminó. Los resultados se guardan en estadísticas.', 'İzleyiciler yayının bittiğini görecek. Sonuçlar analizde saklanır.', '观众会看到直播已结束，数据将保存到分析中。'],
    keep_live: ['Продолжить эфир', 'Keep streaming', 'Seguir en directo', 'Yayına devam', '继续直播'],
    summary: ['Итоги эфира', 'Stream summary', 'Resumen del directo', 'Yayın özeti', '直播总结'],
    close: ['Закрыть', 'Close', 'Cerrar', 'Kapat', '关闭'],
    cam_denied: ['Нет доступа к камере и микрофону. Разреши его в настройках браузера и попробуй снова.', 'No access to camera and microphone. Allow it in your browser settings and try again.', 'Sin acceso a cámara y micrófono. Permítelo en el navegador e inténtalo de nuevo.', 'Kamera ve mikrofona erişim yok. Tarayıcı ayarlarından izin ver ve tekrar dene.', '无法使用摄像头和麦克风。请在浏览器设置中允许后重试。'],
    preview_hint: ['Так тебя увидят зрители', 'This is what viewers will see', 'Esto es lo que verán los espectadores', 'İzleyiciler seni böyle görecek', '观众将看到这个画面'],
    /* ── аналитика ── */
    stats_title: ['Аналитика эфиров', 'Stream analytics', 'Estadísticas de directos', 'Yayın analizi', '直播数据分析'],
    st_streams: ['Эфиров', 'Streams', 'Directos', 'Yayın', '场次'],
    st_time: ['В эфире', 'Time live', 'Tiempo en directo', 'Yayın süresi', '直播时长'],
    st_unique: ['Просмотров', 'Views', 'Vistas', 'İzlenme', '观看人数'],
    st_peak: ['Пик зрителей', 'Peak viewers', 'Máximo de espectadores', 'En yüksek izleyici', '最高在线'],
    st_likes: ['Лайков', 'Likes', 'Me gusta', 'Beğeni', '点赞'],
    st_followers: ['Подписчиков', 'Subscribers', 'Suscriptores', 'Aboneler', '关注者'],
    st_new: ['Новых подписок', 'New subscribers', 'Nuevos suscriptores', 'Yeni abone', '新增关注'],
    st_messages: ['Сообщений', 'Messages', 'Mensajes', 'Mesaj', '消息'],
    history: ['История эфиров', 'Stream history', 'Historial de directos', 'Yayın geçmişi', '直播历史'],
    no_history: ['Эфиров пока не было. Начни первый — и здесь появится статистика.', 'No streams yet. Go live and your stats will show up here.', 'Aún no hay directos. Empieza uno y verás aquí tus estadísticas.', 'Henüz yayın yok. Bir yayın aç, istatistikler burada görünsün.', '还没有直播。开播后数据会显示在这里。'],
    live_label: ['идёт сейчас', 'live now', 'en directo', 'şu an canlı', '直播中'],
    h: ['ч', 'h', 'h', 's', '小时'], m: ['мин', 'min', 'min', 'dk', '分'], s: ['сек', 'sec', 's', 'sn', '秒'],
    /* ── настройки ── */
    settings: ['Настройки MLive', 'MLive settings', 'Ajustes de MLive', 'MLive ayarları', 'MLive 设置'],
    mode_label: ['Режим', 'Mode', 'Modo', 'Mod', '模式'],
    mode_hint_v: ['Сейчас ты зритель. Включи режим стримера, чтобы вести эфиры.', 'You are a viewer. Switch to streamer mode to go live.', 'Ahora eres espectador. Activa el modo streamer para hacer directos.', 'Şu an izleyicisin. Yayın açmak için yayıncı moduna geç.', '你目前是观众。切换到主播模式即可开播。'],
    mode_hint_s: ['Сейчас ты стример. Можно выйти из режима стримера и смотреть как зритель.', 'You are a streamer. You can leave streamer mode and watch as a viewer.', 'Ahora eres streamer. Puedes salir del modo streamer y ver como espectador.', 'Şu an yayıncısın. Yayıncı modundan çıkıp izleyici olarak izleyebilirsin.', '你目前是主播。可以退出主播模式，以观众身份观看。'],
    switch_account: ['Сменить аккаунт MLive', 'Switch MLive account', 'Cambiar cuenta de MLive', 'MLive hesabını değiştir', '切换 MLive 账号'],
    sign_out: ['Выйти из MLive', 'Sign out of MLive', 'Salir de MLive', 'MLive’dan çık', '退出 MLive'],
    sign_out_d: ['Аккаунты сохранятся. При следующем входе спросим ник и кто ты: зритель или стример.', 'Your accounts stay saved. Next time we will ask for a nickname and your role.', 'Tus cuentas se guardan. La próxima vez te pediremos apodo y rol.', 'Hesapların saklanır. Bir dahaki girişte takma ad ve rol sorulur.', '账号会保留。下次进入时会再次询问昵称和身份。'],
    replay_tips: ['Показать подсказки заново', 'Show the tips again', 'Mostrar los consejos otra vez', 'İpuçlarını tekrar göster', '重新显示新手提示'],
    linked_to: ['Привязан к аккаунту Mchat', 'Linked to your Mchat account', 'Vinculado a tu cuenta de Mchat', 'Mchat hesabına bağlı', '已绑定 Mchat 账号'],
    /* ── ошибки ── */
    e_bad_nick: ['Ник: 3–20 символов, буквы, цифры, _ и . (не только цифры)', 'Nickname: 3–20 characters, letters, digits, _ and . (not only digits)', 'Apodo: 3–20 caracteres, letras, números, _ y . (no solo números)', 'Takma ad: 3–20 karakter, harf, rakam, _ ve . (sadece rakam olmaz)', '昵称：3–20 个字符，字母、数字、_ 和 .（不能全是数字）'],
    e_nick_taken: ['Этот ник уже занят', 'This nickname is taken', 'Ese apodo ya está en uso', 'Bu takma ad alınmış', '该昵称已被占用'],
    e_nick_reserved: ['Этот ник зарезервирован', 'This nickname is reserved', 'Ese apodo está reservado', 'Bu takma ad ayrılmış', '该昵称为保留名称'],
    e_too_many: ['Можно не больше 3 аккаунтов MLive', 'You can have up to 3 MLive accounts', 'Puedes tener hasta 3 cuentas de MLive', 'En fazla 3 MLive hesabın olabilir', '最多可以有 3 个 MLive 账号'],
    e_disabled: ['Эфиры пока не настроены на сервере (нужны ключи ZEGO)', 'Streaming is not configured on the server yet (ZEGO keys needed)', 'Los directos aún no están configurados en el servidor (faltan claves ZEGO)', 'Yayınlar sunucuda henüz yapılandırılmamış (ZEGO anahtarları gerekli)', '服务器尚未配置直播（需要 ZEGO 密钥）'],
    e_not_found: ['Эфир уже закончился', 'This stream is over', 'Este directo ya terminó', 'Bu yayın bitti', '该直播已结束'],
    e_rate: ['Не так быстро — подожди секунду', 'Slow down — wait a second', 'Más despacio, espera un segundo', 'Yavaş — bir saniye bekle', '慢一点，稍等一秒'],
    e_title: ['Напиши название эфира', 'Enter a stream title', 'Escribe un título para el directo', 'Yayına bir başlık yaz', '请填写直播标题'],
    e_not_streamer: ['Включи режим стримера в настройках MLive', 'Turn on streamer mode in MLive settings', 'Activa el modo streamer en los ajustes de MLive', 'MLive ayarlarından yayıncı modunu aç', '请在 MLive 设置中开启主播模式'],
    e_generic: ['Не получилось. Попробуй ещё раз', 'Something went wrong. Try again', 'Algo salió mal. Inténtalo de nuevo', 'Bir şeyler ters gitti. Tekrar dene', '出错了，请重试'],
    e_connect: ['Не удалось подключиться к видео', 'Could not connect to the video', 'No se pudo conectar al vídeo', 'Görüntüye bağlanılamadı', '无法连接视频'],
    new_follower: ['новый подписчик', 'new subscriber', 'nuevo suscriptor', 'yeni abone', '新关注者'],
    /* ── кнопки экскурсии ── */
    g_next: ['Дальше', 'Next', 'Siguiente', 'İleri', '下一步'],
    g_back: ['Назад', 'Back', 'Atrás', 'Geri', '上一步'],
    g_skip: ['Пропустить', 'Skip', 'Omitir', 'Atla', '跳过'],
    g_done: ['Понятно!', 'Got it!', '¡Entendido!', 'Anladım!', '明白了！'],
    /* ── реплики приведения ── */
    gi_ask_v: ['Привет! Я Призрак, помощник MLive 👻 Показать, как тут всё работает?', 'Hi! I am Ghost, your MLive helper 👻 Want a quick tour?', '¡Hola! Soy Fantasma, tu ayudante de MLive 👻 ¿Te hago un recorrido rápido?', 'Selam! Ben Hayalet, MLive yardımcınım 👻 Kısa bir tur ister misin?', '你好！我是幽灵，MLive 的小助手 👻 想让我带你快速逛一圈吗？'],
    gi_ask_s: ['Привет! Я Призрак 👻 Помогу тебе провести первый эфир шаг за шагом. Показать?', 'Hi! I am Ghost 👻 I will help you run your first stream step by step. Show me?', '¡Hola! Soy Fantasma 👻 Te ayudo con tu primer directo paso a paso. ¿Empezamos?', 'Selam! Ben Hayalet 👻 İlk yayınında adım adım yardım edeceğim. Gösterelim mi?', '你好！我是幽灵 👻 我会一步步帮你完成第一次直播。要看看吗？'],
    gi_yes: ['Покажи', 'Show me', 'Muéstrame', 'Göster', '带我看看'],
    gi_no: ['Я знаю', 'I know', 'Ya sé', 'Biliyorum', '我会了'],
    gi_ok: ['Хорошо! Если понадоблюсь — нажми на меня в углу экрана 👋', 'Okay! If you need me, tap me in the corner of the screen 👋', '¡Vale! Si me necesitas, tócame en la esquina de la pantalla 👋', 'Tamam! İhtiyacın olursa köşedeki bana dokun 👋', '好的！需要我时，点一下屏幕角落的我 👋'],
    /* зритель: главная */
    gv1: ['Тут всё просто. Ты зритель: смотришь эфиры, ставишь лайки, пишешь в чат и подписываешься на стримеров.', 'It is simple here. As a viewer you watch streams, send likes, chat and subscribe to streamers.', 'Aquí todo es fácil. Como espectador ves directos, das me gusta, chateas y te suscribes a streamers.', 'Burada her şey kolay. İzleyici olarak yayın izler, beğenir, sohbet eder ve yayıncılara abone olursun.', '这里很简单：作为观众，你可以看直播、点赞、聊天，还能关注主播。'],
    gv2: ['Вот эфиры, которые идут прямо сейчас. Нажми на любой, чтобы зайти. Те, на кого ты подписан, всегда сверху.', 'These are the streams live right now. Tap one to join. Streamers you follow are always on top.', 'Estos son los directos activos ahora. Toca uno para entrar. Los que sigues salen primero.', 'Şu an canlı olan yayınlar burada. Girmek için birine dokun. Abone olduklarının hep üstte.', '这里是正在进行的直播，点一下就能进入。你关注的主播会排在最前面。'],
    gv3: ['Здесь можно обновить список. Он и сам обновляется каждые несколько секунд.', 'Refresh the list here. It also refreshes by itself every few seconds.', 'Aquí puedes actualizar la lista. También se actualiza sola cada pocos segundos.', 'Listeyi buradan yenileyebilirsin. Zaten birkaç saniyede bir kendiliğinden yenilenir.', '在这里可以刷新列表，它也会每隔几秒自动刷新。'],
    gv4: ['А здесь настройки: можно сменить ник или аккаунт MLive, стать стримером или выйти из MLive.', 'And here are the settings: change your nickname or MLive account, become a streamer or sign out.', 'Y aquí los ajustes: cambia de apodo o de cuenta, hazte streamer o sal de MLive.', 'Burası ayarlar: takma adını ya da MLive hesabını değiştir, yayıncı ol veya çık.', '这里是设置：可以更换昵称或 MLive 账号、成为主播，或退出 MLive。'],
    /* зритель: просмотр */
    gw1: ['Ты в эфире! Сверху — профиль стримера. Нажми «Подписаться», чтобы не пропустить его следующие эфиры.', 'You are in the stream! The streamer’s profile is at the top. Tap Subscribe so you do not miss their next streams.', '¡Estás en el directo! Arriba está el perfil del streamer. Toca Suscribirse para no perderte los próximos.', 'Yayındasın! Üstte yayıncının profili var. Sonraki yayınları kaçırmamak için Abone ol’a dokun.', '你已进入直播间！顶部是主播资料，点“关注”就不会错过下一场。'],
    gw2: ['Тут видно, сколько зрителей смотрит и сколько лайков набрал эфир.', 'Here you can see how many people are watching and how many likes the stream has.', 'Aquí ves cuánta gente mira y cuántos me gusta tiene el directo.', 'Burada kaç kişinin izlediğini ve yayının kaç beğeni aldığını görürsün.', '这里显示正在观看的人数和直播获得的点赞数。'],
    gw3: ['Хочешь поддержать стримера? Просто нажимай на экран — каждое касание это лайк ❤️', 'Want to support the streamer? Just tap the screen — every tap is a like ❤️', '¿Quieres apoyar al streamer? Toca la pantalla: cada toque es un me gusta ❤️', 'Yayıncıyı desteklemek ister misin? Ekrana dokun — her dokunuş bir beğeni ❤️', '想支持主播？直接点屏幕，每点一下就是一个赞 ❤️'],
    gw4: ['А тут чат эфира. Пиши сообщения — их увидят все: и стример, и другие зрители.', 'And here is the stream chat. Write a message — the streamer and everyone else will see it.', 'Y aquí está el chat. Escribe un mensaje: lo verán el streamer y todos los demás.', 'Burası yayın sohbeti. Mesaj yaz — yayıncı ve herkes görür.', '这里是直播聊天。发一条消息，主播和其他观众都能看到。'],
    /* стример: студия */
    gs1: ['Отлично, ты стример! Сначала придумай название эфира: коротко и понятно, чтобы зрители захотели зайти.', 'Great, you are a streamer! First give your stream a title: short and clear, so people want to join.', '¡Genial, eres streamer! Primero pon un título al directo: corto y claro para que la gente quiera entrar.', 'Harika, yayıncısın! Önce yayına bir başlık ver: kısa ve net olsun ki insanlar girmek istesin.', '太棒了，你是主播！先给直播起个标题：简短明了，让大家想点进来。'],
    gs2: ['Здесь предпросмотр: так тебя увидят зрители. Проверь свет и кадр.', 'This is the preview: this is what viewers will see. Check your light and framing.', 'Esta es la vista previa: así te verán los espectadores. Revisa la luz y el encuadre.', 'Bu önizleme: izleyiciler seni böyle görecek. Işığı ve kadrajı kontrol et.', '这是预览，观众会看到同样的画面。检查一下光线和构图吧。'],
    gs3: ['Тут камера и микрофон: можно выключить звук, отключить картинку или перевернуть камеру на телефоне.', 'Camera and microphone controls: mute the sound, hide the picture, or flip the camera on a phone.', 'Controles de cámara y micrófono: silencia, apaga la imagen o gira la cámara del móvil.', 'Kamera ve mikrofon kontrolleri: sesi kapat, görüntüyü gizle veya telefonda kamerayı çevir.', '这里是摄像头和麦克风控制：可以静音、关闭画面，手机上还能翻转镜头。'],
    gs4: ['Когда всё готово — жми «Выйти в эфир». Подписчики получат уведомление, что ты начал.', 'When you are ready, press Go live. Your subscribers get a notification that you started.', 'Cuando estés listo, pulsa Salir en directo. Tus suscriptores recibirán un aviso.', 'Hazır olunca Canlı yayına çık’a bas. Abonelerine yayına başladığın bildirilir.', '准备好后点“开始直播”，关注你的人会收到开播通知。'],
    /* стример: в эфире */
    gl1: ['Ты в эфире! Сверху видно время, сколько зрителей смотрит и сколько лайков.', 'You are live! At the top you see the time, how many people watch and the likes.', '¡Estás en directo! Arriba ves el tiempo, los espectadores y los me gusta.', 'Yayındasın! Üstte süreyi, izleyici sayısını ve beğenileri görürsün.', '你正在直播！顶部显示时长、观看人数和点赞数。'],
    gl2: ['Это чат: зрители пишут тебе, ты можешь отвечать. Новые подписчики тоже появятся тут уведомлением.', 'This is the chat: viewers write to you and you can reply. New subscribers show up as a notice too.', 'Este es el chat: los espectadores te escriben y puedes responder. Los nuevos suscriptores también salen aquí.', 'Burası sohbet: izleyiciler yazar, sen yanıtlarsın. Yeni aboneler de burada bildirilir.', '这是聊天区：观众给你留言，你可以回复。新关注者也会在这里提醒。'],
    gl3: ['Когда закончишь — нажми «Завершить». Я покажу итоги, а вся статистика сохранится во вкладке «Аналитика».', 'When you are done, press End. I will show the summary and all stats are kept in the Analytics tab.', 'Cuando termines, pulsa Terminar. Te mostraré el resumen y las estadísticas quedan en la pestaña Estadísticas.', 'Bitirince Bitir’e bas. Özeti göstereceğim, tüm istatistikler Analiz sekmesinde saklanır.', '结束时点“结束”。我会展示总结，所有数据都保存在“数据”页。'],
    /* стример: аналитика */
    ga1: ['Тут итоги по всем твоим эфирам: сколько длились, сколько было зрителей, лайков и новых подписок.', 'Here are totals across all your streams: how long you streamed, viewers, likes and new subscribers.', 'Aquí están los totales de todos tus directos: duración, espectadores, me gusta y nuevos suscriptores.', 'Tüm yayınlarının toplamı burada: süre, izleyici, beğeni ve yeni aboneler.', '这里是你所有直播的汇总：时长、观众、点赞和新增关注。'],
    ga2: ['А это история: у каждого эфира своя карточка с цифрами. Так видно, какие эфиры заходят лучше всего.', 'And this is the history: every stream has its own card with numbers, so you see which ones work best.', 'Y esto es el historial: cada directo tiene su tarjeta con cifras para ver cuáles funcionan mejor.', 'Burası geçmiş: her yayının kendi kartı var, hangilerinin daha iyi gittiğini görürsün.', '这是历史记录：每场直播都有自己的数据卡片，方便看哪场效果最好。'],
  };
  const LANGS = ['ru', 'en', 'es', 'tr', 'zh'];
  const cur = () => { try { const l = (root.I18N && root.I18N.lang) || localStorage.getItem('mchat_lang') || 'ru'; return LANGS.indexOf(l) >= 0 ? l : 'en'; } catch (e) { return 'ru'; } };
  /** t('ключ') → строка на текущем языке Mchat; {0} {1} подставляются из аргументов. */
  root.mlT = function (key) {
    const row = S[key]; if (!row) return key;
    const a = Array.prototype.slice.call(arguments, 1);
    return row[LANGS.indexOf(cur())].replace(/\{(\d)\}/g, (_, i) => (a[i] == null ? '' : a[i]));
  };
  root.mlStrings = S; root.mlLangs = LANGS;
})(typeof window !== 'undefined' ? window : globalThis);
