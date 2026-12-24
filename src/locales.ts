export const menuLanguages = [['uk', 'Українська'], ['en', 'English'], ['ru', 'Русский'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español']] as const;
export type Language = typeof menuLanguages[number][0];

const keys = [
  'home','explore','search','library','favorites','recent','playlists','newPlaylist','settings','insights','navigation','skip',
  'back','forward','searchPlaceholder','heroTitle','heroText','playMix','browse','trending','latest','genres','showAll','source','sources',
  'continue','playAll','play','pause','prev','next','shuffle','repeat','repeatAll','repeatOne','repeatOff','volume','mute','unmute','seek',
  'nowPlaying','idle','idleHint','queue','upNext','clear','enqueue','playNext','remove','up','down','close','favorite','unfavorite','more',
  'addPlaylist','emptyQueue','emptyFavorites','emptyHistory','emptyPlaylists','emptyPlaylist','playlistName','create','cancel','rename',
  'deletePlaylist','confirmDelete','loading','unavailable','noResults','emptySearch','searchHint','searchRecent','searchFailed','offline',
  'results','all','tracks','artists','albums','onlyAudio','filters','minDuration','maxDuration','license','year','genre','external',
  'loadMore','details','openOriginal','metadata','full','conditional','externalOnly','disabled','auth','rateLimited','ready',
  'appearance','theme','dark','light','system','language','playback','autoplay','audioEffects','audioEffectsHint','privacy','privacyHint',
  'export','import','clearHistory','clearCache','clearData','confirmClear','done','badBackup','storageError','shortcuts','seekBack',
  'seekForward','louder','quieter','failedAudio','gesture','unknown','eq','visualizer','effectsUnavailable','eqReset','preamp','preset',
  'flat','bass','vocals','bars','wave','circle','pulse','follow','unfollow','discography','addAlbum','removeAlbum','moreLike','lessLike',
  'blockArtist','skipTrack','mixText','mixEmpty','mine','topArtists','listenTime','listenedTracks','completed','day','week','month','lifetime',
  'notFound','electronic','jazz','rock','classical','ambient','hiphop','instrumental','indie','audiusNote','ccNote','archiveNote','openNote',
  'commonsNote','funkNote','peerNote','youtubeNote','enabled','status','retries','resume',
  'rate','treble','pop','description','artworkUrl','duplicate','save','sort','editPlaylist','update','updateReady',
] as const;
type TranslationKey = typeof keys[number];
function translation(lines: string) {
  const values = lines.trim().split('\n').flatMap((line) => line.trim().split('|'));
  if (values.length !== keys.length) throw new Error('Incomplete AlexFlow translation: ' + values.length + '/' + keys.length);
  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Record<TranslationKey, string>;
}

export const extraTranslations = {
  ru: translation(`
Главная|Обзор|Поиск|Моя музыка|Избранное|История|Плейлисты|Создать плейлист|Настройки|Статистика|Навигация|К основному содержимому
Назад|Вперёд|Треки, исполнители, альбомы|Музыка в твоём ритме|Независимые каталоги, новые имена и любимые треки в одном потоке.|Слушать микс|Обзор музыки|Популярное сейчас|Новые композиции|Обзор по жанрам|Смотреть все|Источник|Источники
Продолжить прослушивание|Слушать всё|Воспроизвести|Пауза|Предыдущий трек|Следующий трек|Перемешать|Повторить|Повторять очередь|Повторять трек|Отключить повтор|Громкость|Выключить звук|Включить звук|Позиция воспроизведения
Сейчас играет|Выбери музыку|Здесь появится текущий трек|Очередь|Далее в очереди|Очистить|Добавить в очередь|Воспроизвести следующим|Удалить|Поднять|Опустить|Закрыть|Добавить в избранное|Удалить из избранного|Действия с треком
Добавить в плейлист|Очередь пуста. Добавь треки из поиска или обзора.|Здесь появятся сохранённые треки.|История появится после прослушивания музыки.|Создай плейлист, чтобы собрать треки.|Добавь треки через меню действий.|Название плейлиста|Создать|Отмена|Переименовать
Удалить плейлист|Удалить этот плейлист?|Загрузка…|Временно недоступно|Нет результатов|Поиск по музыкальным каталогам|Введи название трека, исполнителя или альбома.|Недавние запросы|Каталог недоступен. Попробуй ещё раз.|Нет подключения. Сохранённая библиотека доступна.
Результаты · {{count}}|Всё|Треки|Исполнители|Альбомы|Только полное аудио|Фильтры|От, мин|До, мин|Лицензия|Год|Жанр|Найти на YouTube Music
Показать ещё|Подробнее|Открыть оригинал|Только метаданные|Полное аудио|Аудио у отдельных треков|Только внешний поиск|Отключено|Нужна авторизация|Лимит запросов|Доступно
Внешний вид|Тема|Тёмная|Светлая|Системная|Язык|Воспроизведение|Автоматически воспроизводить следующий трек|Включить аудиоэффекты|Требуется источник с CORS. Действует со следующего трека.|Данные и конфиденциальность|Библиотека и история хранятся в браузере. Поиск и воспроизведение обращаются к выбранным каталогам.
Экспорт библиотеки|Импорт библиотеки|Очистить историю|Очистить кеш поиска|Удалить локальные данные|Удалить выбранные локальные данные?|Готово|Импорт библиотеки не удался.|Не удалось сохранить локальные данные.|Сочетания клавиш|Назад на 5 секунд
Вперёд на 5 секунд|Прибавить громкость|Убавить громкость|Трек не удалось воспроизвести. Попробуй другой источник или следующий трек.|Нажми «Воспроизвести», чтобы начать.|Неизвестный исполнитель|Эквалайзер|Визуализатор|Этот источник поддерживает обычное воспроизведение.|Сбросить|Предусиление|Пресет
Нейтральный|Усиление басов|Вокал|Спектр|Осциллограмма|Круговой спектр|Пульсация|Подписаться|Отписаться|Дискография|Сохранить альбом|Удалить из библиотеки|Больше похожего|Меньше похожего
Не рекомендовать исполнителя|Пропустить|Микс учитывает избранное и историю. Выбери жанр или начни с популярных треков.|Для микса пока нет доступных треков.|Твоя библиотека|Частые исполнители|Минуты прослушивания|Прослушанные треки|Завершённые прослушивания|День|Неделя|Месяц|Всё время
Страница не найдена|Электроника|Джаз|Рок|Классика|Эмбиент|Хип-хоп|Инструментальная|Инди|Поиск, чарты, релизы и открытые аудиопотоки.|Ремиксы Creative Commons. Поиск через шлюз.|Музыкальные коллекции с явной лицензией Creative Commons.|Индекс Creative Commons. Доступность зависит от источника.
Музыкальные записи со свободной лицензией.|Открытые инстансы Funkwhale. Доступ зависит от инстанса и лицензии.|Требуется инстанс с открытыми аудиофайлами.|Открывает результаты на music.youtube.com.|Включено|Состояние каталогов|Попробовать ещё раз|Продолжить
Скорость воспроизведения|Высокие частоты|Поп|Описание|URL обложки|Дублировать|Сохранить|Сортировать|Редактировать плейлист|Обновить|Доступна новая версия AlexFlow.
`),
  fr: translation(`
Accueil|Découvrir|Recherche|Ma musique|Favoris|Historique|Playlists|Créer une playlist|Paramètres|Statistiques|Navigation|Aller au contenu
Précédent|Suivant|Titres, artistes, albums|La musique à ton rythme|Catalogues indépendants, nouvelles découvertes et titres favoris dans un même flux.|Écouter le mix|Découvrir la musique|Tendances|Nouveaux titres|Explorer par genre|Tout voir|Source|Sources
Reprendre l’écoute|Tout écouter|Écouter|Pause|Titre précédent|Titre suivant|Aléatoire|Répéter|Répéter la file|Répéter le titre|Désactiver la répétition|Volume|Couper le son|Rétablir le son|Position de lecture
En cours|Choisis de la musique|Le titre en cours s’affichera ici|File d’attente|À suivre|Effacer|Ajouter à la file|Écouter ensuite|Retirer|Monter|Descendre|Fermer|Ajouter aux favoris|Retirer des favoris|Actions du titre
Ajouter à une playlist|La file est vide. Ajoute des titres depuis la recherche ou la découverte.|Tes titres enregistrés apparaîtront ici.|Ton historique apparaît après avoir écouté de la musique.|Crée une playlist pour regrouper tes titres.|Ajoute des titres depuis leur menu d’actions.|Nom de la playlist|Créer|Annuler|Renommer
Supprimer la playlist|Supprimer cette playlist ?|Chargement…|Indisponible temporairement|Aucun résultat|Rechercher dans les catalogues|Saisis le nom d’un titre, d’un artiste ou d’un album.|Recherches récentes|Le catalogue est indisponible. Réessaie.|Tu es hors ligne. Ta bibliothèque reste disponible.
Résultats · {{count}}|Tout|Titres|Artistes|Albums|Audio intégral uniquement|Filtres|De, min|À, min|Licence|Année|Genre|Rechercher sur YouTube Music
Afficher plus|Détails|Voir l’original|Métadonnées uniquement|Audio intégral|Audio sur certains titres|Recherche externe uniquement|Désactivé|Authentification requise|Limite de requêtes|Disponible
Apparence|Thème|Sombre|Clair|Système|Langue|Lecture|Lire automatiquement le titre suivant|Activer les effets audio|Nécessite une source compatible CORS. S’applique au titre suivant.|Données et confidentialité|La bibliothèque et l’historique restent dans ce navigateur. Les recherches et la lecture contactent les catalogues choisis.
Exporter la bibliothèque|Importer la bibliothèque|Effacer l’historique|Vider le cache de recherche|Supprimer les données locales|Supprimer les données locales sélectionnées ?|Terminé|Impossible d’importer la bibliothèque.|Impossible d’enregistrer les données locales.|Raccourcis clavier|Reculer de 5 secondes
Avancer de 5 secondes|Augmenter le volume|Réduire le volume|Lecture impossible. Essaie une autre source ou le titre suivant.|Appuie sur Écouter pour démarrer.|Artiste inconnu|Égaliseur|Visualiseur|La source actuelle permet la lecture standard.|Réinitialiser|Préampli|Préréglage
Neutre|Renforcer les basses|Voix|Spectre|Forme d’onde|Spectre circulaire|Pulsation|Suivre|Ne plus suivre|Discographie|Enregistrer l’album|Retirer de la bibliothèque|Plus de titres similaires|Moins de titres similaires
Ne plus recommander cet artiste|Passer|Le mix s’adapte à tes favoris et à ton historique. Choisis un genre ou commence par les tendances.|Aucun titre disponible pour ce mix.|Ta bibliothèque|Artistes les plus écoutés|Minutes écoutées|Titres écoutés|Écoutes terminées|Jour|Semaine|Mois|Depuis le début
Page introuvable|Électronique|Jazz|Rock|Classique|Ambient|Hip-hop|Instrumental|Indé|Recherche, tendances, nouveautés et flux audio publics.|Remixes Creative Commons. Recherche via la passerelle.|Collections musicales avec licence Creative Commons explicite.|Index Creative Commons. Les fichiers dépendent des sites d’origine.
Enregistrements musicaux sous licence libre.|Instances publiques Funkwhale. L’accès dépend de l’instance et de la licence.|Nécessite une instance avec des fichiers audio publics.|Ouvre les résultats sur music.youtube.com.|Activé|État des catalogues|Réessayer|Reprendre
Vitesse de lecture|Renforcer les aigus|Pop|Description|URL de la pochette|Dupliquer|Enregistrer|Trier|Modifier la playlist|Mettre à jour|Une nouvelle version d’AlexFlow est disponible.
`),
  de: translation(`
Startseite|Entdecken|Suchen|Meine Musik|Favoriten|Verlauf|Playlists|Playlist erstellen|Einstellungen|Statistik|Navigation|Zum Hauptinhalt
Zurück|Vorwärts|Titel, Künstler, Alben|Musik in deinem Rhythmus|Unabhängige Kataloge, neue Entdeckungen und Lieblingstitel an einem Ort.|Mix hören|Musik entdecken|Aktuell beliebt|Neue Titel|Nach Genre stöbern|Alle anzeigen|Quelle|Quellen
Weiterhören|Alles abspielen|Abspielen|Pause|Vorheriger Titel|Nächster Titel|Zufallswiedergabe|Wiederholen|Warteschlange wiederholen|Titel wiederholen|Wiederholung aus|Lautstärke|Stummschalten|Ton einschalten|Wiedergabeposition
Aktuelle Wiedergabe|Wähle Musik aus|Hier erscheint der aktuelle Titel|Warteschlange|Als Nächstes|Leeren|Zur Warteschlange hinzufügen|Als Nächstes abspielen|Entfernen|Nach oben|Nach unten|Schließen|Zu Favoriten hinzufügen|Aus Favoriten entfernen|Titelaktionen
Zur Playlist hinzufügen|Keine Titel in der Warteschlange. Füge Titel aus Suche oder Entdecken hinzu.|Gespeicherte Titel erscheinen hier.|Dein Verlauf erscheint nach dem Musikhören.|Erstelle eine Playlist für deine Titel.|Füge Titel über ihr Aktionsmenü hinzu.|Name der Playlist|Erstellen|Abbrechen|Umbenennen
Playlist löschen|Diese Playlist löschen?|Wird geladen…|Vorübergehend nicht verfügbar|Keine Ergebnisse|Musikkataloge durchsuchen|Gib einen Titel, Künstler oder ein Album ein.|Letzte Suchanfragen|Der Katalog ist nicht verfügbar. Versuche es erneut.|Du bist offline. Deine gespeicherte Bibliothek ist verfügbar.
Ergebnisse · {{count}}|Alle|Titel|Künstler|Alben|Nur vollständiges Audio|Filter|Ab, Min.|Bis, Min.|Lizenz|Jahr|Genre|Auf YouTube Music suchen
Mehr anzeigen|Details|Original öffnen|Nur Metadaten|Vollständiges Audio|Audio bei ausgewählten Titeln|Nur externe Suche|Deaktiviert|Anmeldung erforderlich|Anfragelimit erreicht|Verfügbar
Darstellung|Design|Dunkel|Hell|System|Sprache|Wiedergabe|Nächsten Titel automatisch abspielen|Audioeffekte aktivieren|Benötigt eine CORS-fähige Quelle. Gilt ab dem nächsten Titel.|Daten und Datenschutz|Bibliothek und Verlauf bleiben in diesem Browser. Suche und Wiedergabe kontaktieren ausgewählte Kataloge.
Bibliothek exportieren|Bibliothek importieren|Verlauf löschen|Suchcache leeren|Lokale Daten löschen|Ausgewählte lokale Daten löschen?|Fertig|Import der Bibliothek fehlgeschlagen.|Lokale Daten konnten nicht gespeichert werden.|Tastenkürzel|5 Sekunden zurück
5 Sekunden vor|Lauter|Leiser|Der Titel konnte nicht abgespielt werden. Probiere eine andere Quelle oder den nächsten Titel.|Drücke Abspielen, um zu starten.|Unbekannter Künstler|Equalizer|Visualisierung|Die aktuelle Quelle unterstützt die Standardwiedergabe.|Zurücksetzen|Vorverstärkung|Voreinstellung
Neutral|Bassverstärkung|Gesang|Spektrum|Wellenform|Kreisspektrum|Puls|Folgen|Nicht mehr folgen|Diskografie|Album speichern|Aus Bibliothek entfernen|Mehr davon|Weniger davon
Diesen Künstler nicht empfehlen|Überspringen|Der Mix passt sich deinen Favoriten und deinem Verlauf an. Wähle ein Genre oder beginne mit beliebten Titeln.|Für diesen Mix sind noch keine Titel verfügbar.|Deine Bibliothek|Meistgehörte Künstler|Gehörte Minuten|Gehörte Titel|Zu Ende gehörte Titel|Tag|Woche|Monat|Gesamter Zeitraum
Seite nicht gefunden|Elektronisch|Jazz|Rock|Klassik|Ambient|Hip-Hop|Instrumental|Indie|Suche, Charts, Neuerscheinungen und öffentliche Audiostreams.|Creative-Commons-Remixes. Suche über das Gateway.|Musiksammlungen mit ausdrücklicher Creative-Commons-Lizenz.|Creative-Commons-Index. Dateien hängen vom Originalanbieter ab.
Musikaufnahmen unter freier Lizenz.|Öffentliche Funkwhale-Instanzen. Zugriff hängt von Instanz und Lizenz ab.|Erfordert eine Instanz mit öffentlichen Audiodateien.|Öffnet Ergebnisse auf music.youtube.com.|Aktiviert|Katalogstatus|Erneut versuchen|Fortsetzen
Wiedergabegeschwindigkeit|Höhenverstärkung|Pop|Beschreibung|Cover-URL|Duplizieren|Speichern|Sortieren|Playlist bearbeiten|Aktualisieren|Eine neue AlexFlow-Version ist verfügbar.
`),
  es: translation(`
Inicio|Explorar|Buscar|Mi música|Favoritos|Historial|Listas|Crear lista|Ajustes|Estadísticas|Navegación|Ir al contenido principal
Atrás|Adelante|Canciones, artistas, álbumes|Música a tu ritmo|Catálogos independientes, nuevos descubrimientos y tus canciones favoritas en un mismo flujo.|Escuchar mezcla|Explorar música|Tendencias|Nuevas canciones|Explorar por género|Ver todo|Fuente|Fuentes
Seguir escuchando|Reproducir todo|Reproducir|Pausa|Canción anterior|Canción siguiente|Aleatorio|Repetir|Repetir la cola|Repetir la canción|Desactivar repetición|Volumen|Silenciar|Activar sonido|Posición de reproducción
En reproducción|Elige música|Aquí aparecerá la canción actual|Cola|A continuación|Borrar|Añadir a la cola|Reproducir después|Eliminar|Subir|Bajar|Cerrar|Añadir a favoritos|Quitar de favoritos|Acciones de canción
Añadir a una lista|La cola está vacía. Añade canciones desde la búsqueda o la exploración.|Aquí aparecerán las canciones guardadas.|El historial aparecerá al escuchar música.|Crea una lista para reunir tus canciones.|Añade canciones desde el menú de acciones.|Nombre de la lista|Crear|Cancelar|Cambiar nombre
Eliminar lista|¿Eliminar esta lista?|Cargando…|No disponible temporalmente|Sin resultados|Buscar en catálogos musicales|Escribe el nombre de una canción, un artista o un álbum.|Búsquedas recientes|El catálogo no está disponible. Inténtalo de nuevo.|Sin conexión. Tu biblioteca guardada sigue disponible.
Resultados · {{count}}|Todo|Canciones|Artistas|Álbumes|Solo audio completo|Filtros|Desde, min|Hasta, min|Licencia|Año|Género|Buscar en YouTube Music
Mostrar más|Detalles|Abrir original|Solo metadatos|Audio completo|Audio en algunas canciones|Solo búsqueda externa|Desactivado|Se requiere autenticación|Límite de solicitudes|Disponible
Apariencia|Tema|Oscuro|Claro|Sistema|Idioma|Reproducción|Reproducir automáticamente la siguiente canción|Activar efectos de audio|Requiere una fuente compatible con CORS. Se aplica desde la próxima canción.|Datos y privacidad|Tu biblioteca y tu historial se guardan en este navegador. La búsqueda y la reproducción contactan con los catálogos elegidos.
Exportar biblioteca|Importar biblioteca|Borrar historial|Borrar caché de búsqueda|Eliminar datos locales|¿Eliminar los datos locales seleccionados?|Listo|No se pudo importar la biblioteca.|No se pudieron guardar los datos locales.|Atajos de teclado|Retroceder 5 segundos
Avanzar 5 segundos|Subir volumen|Bajar volumen|No se pudo reproducir la canción. Prueba otra fuente o la canción siguiente.|Pulsa Reproducir para comenzar.|Artista desconocido|Ecualizador|Visualizador|La fuente actual permite la reproducción estándar.|Restablecer|Preamplificador|Preajuste
Plano|Refuerzo de graves|Voces|Espectro|Forma de onda|Espectro circular|Pulso ambiental|Seguir|Dejar de seguir|Discografía|Guardar álbum|Quitar de la biblioteca|Más como esta|Menos como esta
No recomendar este artista|Saltar|La mezcla se adapta a tus favoritos y a tu historial. Elige un género o empieza con las tendencias.|Todavía no hay canciones disponibles para esta mezcla.|Tu biblioteca|Artistas más escuchados|Minutos de escucha|Canciones escuchadas|Reproducciones completas|Día|Semana|Mes|Todo el periodo
Página no encontrada|Electrónica|Jazz|Rock|Clásica|Ambient|Hip-hop|Instrumental|Indie|Búsqueda, tendencias, novedades y audio público.|Remezclas Creative Commons. Búsqueda a través de la pasarela.|Colecciones musicales con licencia Creative Commons explícita.|Índice Creative Commons. Los archivos dependen del sitio original.
Grabaciones musicales con licencia libre.|Instancias públicas de Funkwhale. El acceso depende de la instancia y la licencia.|Requiere una instancia con archivos de audio públicos.|Abre los resultados en music.youtube.com.|Activado|Estado de los catálogos|Intentar de nuevo|Continuar
Velocidad de reproducción|Refuerzo de agudos|Pop|Descripción|URL de portada|Duplicar|Guardar|Ordenar|Editar lista|Actualizar|Hay una nueva versión de AlexFlow.
`),
};

for (const entry of Object.values(extraTranslations)) Object.assign(entry, { mix: 'AlexFlow Mix' });

// Feature strings added after the original fixed-order catalog. Keeping them keyed avoids
// shifting the long positional translation blocks above.
export const featureTranslations = {
  ru: {
    quizzes: 'Викторины', alexfm: 'Alex FM', login: 'Войти', authProfile: 'Профиль', authGuest: 'Гость',
    authSyncIdle: 'Синхронизация не активна', authSyncing: 'Синхронизируем библиотеку…', authSynced: 'Библиотека синхронизирована',
    authSyncError: 'Не удалось синхронизировать. Локальная библиотека в безопасности.', authOffline: 'Нет соединения. Войдите позже — локальная библиотека доступна.',
    authUnavailable: 'Сервис входа временно недоступен. Библиотека работает локально.', authFailed: 'Не удалось войти. Попробуйте ещё раз.',
    loginTitle: 'Вход в AlexFlow', loginSubtitle: 'Войдите, чтобы синхронизировать избранное и плейлисты между устройствами.',
    logout: 'Выйти', signingIn: 'Входим…', signInGoogle: 'Войти через Google', signInGooglePopup: 'Войти через Google в новом окне',
    authDiagnostics: 'Диагностика входа', authDiagStage: 'Этап', authDiagCode: 'Код', authDiagMessage: 'Сообщение',
    authDiagHelp: 'Если вход не завершается: в Firebase Console → Authentication → Sign-in method включите Google; в Settings → Authorized domains добавьте alexflow.vercel.app и localhost; в Google Cloud OAuth redirect URI должен быть https://alexflow-5fed5.firebaseapp.com/__/auth/handler. Отключите блокировщики сторонних cookies или попробуйте обычное окно без расширений.',
    authStageChecking: 'Проверяем сессию Firebase…', authStageSignedIn: 'Вход выполнен, сессия Firebase активна.',
    authStageSignedOut: 'Сессия не активна. Можно войти через Google.', authStageStartingRedirect: 'Перенаправляем в Google…',
    authStageStartingPopup: 'Открываем окно Google…', authStageWaitingPopup: 'Ожидаем завершения входа в окне Google…',
    authStagePopupClosed: 'Окно входа закрыто до завершения. Если вы его не закрывали, браузер мог заблокировать передачу результата — используйте вход через перенаправление.',
    authStagePopupTimeout: 'Окно входа не вернуло результат за 45 секунд. Проверьте блокировку всплывающих окон и cookies или используйте перенаправление.',
    authStageRedirectTimeout: 'Перенаправление не началось. Проверьте блокировщики и попробуйте ещё раз.',
    authStageError: 'Ошибка входа. Код и сообщение ниже.', authStageOffline: 'Нет сети — вход отложен до подключения.',
    authStageUnavailable: 'Firebase Auth недоступен в этом браузере или сети. Работает гостевой режим.',
    authLocalNote: 'Без аккаунта всё хранится только в этом браузере.', authSyncHint: 'При входе избранные треки и плейлисты объединяются с облаком.',
    quizHeading: 'Музыкальные викторины', quizSubtitle: 'Проверь свой музыкальный слух.', quizChoose: 'Выбери игру',
    quizKeyboardNote: 'Управляй цифрами 1–5 и пробелом.',
    quizMetaComposer: 'Классика · 30 с', quizMetaAi: 'ИИ / человек · 30 с', quizMetaEra: 'Эпохи · 30 с', quizMetaGenre: 'Жанры · 25 с',
    quizMetaBlitz: 'Скорость · 10 с', quizMetaInstrument: 'Инструменты · 30 с', quizMetaChronology: 'Хронология · 25 с',
    quizComposer: 'Композитор за 30 секунд', quizAi: 'ИИ или человек?', quizEra: 'Эпоха по звучанию', quizGenre: 'Жанр вслепую',
    quizBlitz: 'Музыкальный блиц', quizInstrument: 'Инструмент или состав', quizChronology: 'Что было раньше?',
    quizComposerDesc: 'Угадай композитора по 30-секундному фрагменту классики.', quizAiDesc: 'Послушай 30 секунд и определи, создал трек ИИ или человек.',
    quizEraDesc: 'Барокко, классицизм, романтизм или современность — определи эпоху по фрагменту.', quizGenreDesc: '25 секунд музыки без названия: выбери жанр из четырёх.',
    quizBlitzDesc: '10 секунд на фрагмент и бонус за скорость.', quizInstrumentDesc: 'Фортепиано, струнные, оркестр или электроника — что звучит?',
    quizChronologyDesc: 'Сравни два произведения и определи, какое появилось раньше.',
    periodBaroque: 'Барокко', periodClassical: 'Классицизм', periodRomantic: 'Романтизм', periodModern: 'XX век / Современность',
    instrumentPiano: 'Фортепиано', instrumentStrings: 'Скрипка / струнные', instrumentOrchestra: 'Симфонический оркестр',
    instrumentChamber: 'Камерный ансамбль / духовые', instrumentElectronic: 'Синтезатор / электроника',
    folk: 'Фолк', blues: 'Блюз', pop: 'Поп', quizOptionAi: 'ИИ', quizOptionHuman: 'Человек',
    quizQuestionComposer: 'Кто композитор?', quizQuestionAi: 'Кто создал эту музыку?', quizQuestionEra: 'К какой эпохе относится произведение?',
    quizQuestionGenre: 'Какой жанр в этом фрагменте?', quizQuestionInstrument: 'Какой инструмент или состав звучит?',
    quizQuestionBlitzComposer: 'Композитор за 10 секунд', quizQuestionBlitzGenre: 'Жанр за 10 секунд',
    quizQuestionChronology: 'Какое из двух произведений написано раньше?', quizQuestionOlder: 'Кто из композиторов старше?',
    quizBack: 'Все викторины', quizBest: 'Рекорд', quizGames: 'Игр: {{count}}', quizNoRecord: 'Пока без результата',
    quizLoading: 'Готовим музыку…', quizUnavailable: 'Не удалось загрузить достаточно треков для этого режима.',
    quizUnavailableHint: 'Проверь соединение или выбери другой режим.', quizStart: 'Начать игру',
    quizHintKeyboard: '1–5 — ответ · Пробел — пауза', quizFinishedTitle: 'Викторина завершена',
    quizGreatResult: 'Отличный слух!', quizKeepListening: 'Ещё немного потренируйся', quizFinishedText: 'Правильных ответов: {{correct}} из {{total}}',
    quizScore: 'Очки', quizAccuracy: 'Точность', quizRestart: 'Играть снова', quizQuestion: 'Вопрос {{current}} из {{total}}',
    quizRoundProgress: 'Прогресс викторины', quizRound: 'Раунд', quizStreak: 'Серия', quizListening: 'Слушай фрагмент',
    quizTimeLeft: 'Осталось секунд', quizPauseClip: 'Пауза фрагмента', quizReplayClip: 'Прослушать ещё раз', quizPlayClip: 'Прослушать фрагмент',
    quizAudioBlocked: 'Браузер ожидает нажатия. Нажми «Прослушать фрагмент».', quizAudioError: 'Не удалось воспроизвести фрагмент. Попробуй следующий вопрос.',
    quizCorrect: 'Верно!', quizWrong: 'Не угадано', quizSpeedBonus: '+{{bonus}} за скорость', quizCorrectAnswer: 'Правильный ответ: {{answer}}',
    quizFact: 'Исторический факт', quizSource: 'Источник', quizSourceLink: 'Источник и лицензия', quizFinish: 'Показать результат',
    quizNext: 'Следующий вопрос', quizSeconds: '{{count}} с', radioAutoplayHint: 'Если браузер заблокировал автозапуск, нажмите кнопку воспроизведения.',
    radioHeading: 'Радио AlexFlow', radioKicker: 'Радио', radioText: 'Открытые каталоги, которые звучат без остановки.',
    radioLiveBadge: '● LIVE', radioNow: 'Сейчас в эфире', radioStations: 'Радиостанции', radioLiveStream: 'Прямой эфир',
    radioStationAlexfm: 'Alex FM Live', radioStationAlexfmDesc: 'Прямой эфир Alex FM.',
    radioStationMix: 'AlexFlow Mix', radioStationMixDesc: 'Популярное из Audius без остановки.',
    radioStationElectronic: 'Electronic / Synth', radioStationElectronicDesc: 'Электроника и синтезаторы из Audius.',
    radioStationJazz: 'Jazz & Lounge', radioStationJazzDesc: 'Джаз из Audius и Incompetech.',
    radioStationClassical: 'Classical Flow', radioStationClassicalDesc: 'Классика из Wikimedia Commons и Musopen.',
    radioStationSuno: 'Suno AI Radio', radioStationSunoDesc: 'ИИ-треки из открытого архива Suno.',
    radioNoTracks: 'Не удалось загрузить треки этой станции.', radioPlaybackError: 'Не удалось воспроизвести поток. Попробуйте следующий трек.',
    freepdNote: 'Музыка FreePD в общественном достоянии (CC0).', iaClassicalNote: 'Классика Internet Archive с проверкой открытых лицензий.',
    great78Note: 'Исторические записи Great 78 Project с проверкой открытых лицензий.',
  },
  fr: {
    quizzes: 'Quiz', alexfm: 'Alex FM', login: 'Se connecter', authProfile: 'Profil', authGuest: 'Invité',
    authSyncIdle: 'Synchronisation inactive', authSyncing: 'Synchronisation de la bibliothèque…', authSynced: 'Bibliothèque synchronisée',
    authSyncError: 'Échec de la synchronisation. Votre bibliothèque locale est intacte.', authOffline: 'Hors ligne. Connectez-vous plus tard — la bibliothèque locale reste disponible.',
    authUnavailable: 'La connexion est temporairement indisponible. La bibliothèque fonctionne en local.', authFailed: 'Connexion impossible. Réessayez.',
    loginTitle: 'Connexion à AlexFlow', loginSubtitle: 'Connectez-vous pour synchroniser favoris et listes entre vos appareils.',
    logout: 'Se déconnecter', signingIn: 'Connexion…', signInGoogle: 'Se connecter avec Google', signInGooglePopup: 'Se connecter avec Google dans une nouvelle fenêtre',
    authDiagnostics: 'Diagnostic de connexion', authDiagStage: 'Étape', authDiagCode: 'Code', authDiagMessage: 'Message',
    authDiagHelp: 'Si la connexion ne se termine pas : dans Firebase Console → Authentication → Sign-in method activez Google ; dans Settings → Authorized domains ajoutez alexflow.vercel.app et localhost ; dans Google Cloud, l’URI de redirection OAuth doit être https://alexflow-5fed5.firebaseapp.com/__/auth/handler. Désactivez les bloqueurs de cookies tiers ou essayez une fenêtre normale sans extensions.',
    authStageChecking: 'Vérification de la session Firebase…', authStageSignedIn: 'Connexion réussie. La session Firebase est active.',
    authStageSignedOut: 'Aucune session active. Vous pouvez vous connecter avec Google.', authStageStartingRedirect: 'Redirection vers Google…',
    authStageStartingPopup: 'Ouverture de la fenêtre Google…', authStageWaitingPopup: 'En attente de la fin de la connexion Google…',
    authStagePopupClosed: 'La fenêtre de connexion s’est fermée avant la fin. Si vous ne l’avez pas fermée, le navigateur a peut-être bloqué le résultat — utilisez la connexion par redirection.',
    authStagePopupTimeout: 'La fenêtre de connexion n’a pas renvoyé de résultat en 45 secondes. Vérifiez les bloqueurs de fenêtres et de cookies ou utilisez la redirection.',
    authStageRedirectTimeout: 'La redirection n’a pas démarré. Vérifiez les bloqueurs et réessayez.',
    authStageError: 'Échec de la connexion. Voir le code et le message ci-dessous.', authStageOffline: 'Pas de réseau — connexion reportée jusqu’à la reconnexion.',
    authStageUnavailable: 'Firebase Auth est indisponible dans ce navigateur ou ce réseau. Le mode invité est actif.',
    authLocalNote: 'Sans compte, tout reste dans ce navigateur.', authSyncHint: 'À la connexion, vos favoris et listes sont fusionnés avec le cloud.',
    quizHeading: 'Quiz musicaux', quizSubtitle: 'Testez votre oreille musicale.', quizChoose: 'Choisissez un jeu',
    quizKeyboardNote: 'Touches 1–5 pour répondre, Espace pour mettre en pause.',
    quizMetaComposer: 'Classique · 30 s', quizMetaAi: 'IA / humain · 30 s', quizMetaEra: 'Époques · 30 s', quizMetaGenre: 'Genres · 25 s',
    quizMetaBlitz: 'Vitesse · 10 s', quizMetaInstrument: 'Instruments · 30 s', quizMetaChronology: 'Chronologie · 25 s',
    quizComposer: 'Compositeur en 30 secondes', quizAi: 'IA ou humain ?', quizEra: 'Devinez l’époque', quizGenre: 'Genre à l’aveugle',
    quizBlitz: 'Blitz musical', quizInstrument: 'Instrument ou formation', quizChronology: 'Quel est le plus ancien ?',
    quizComposerDesc: 'Trouvez le compositeur à partir d’un extrait classique de 30 secondes.', quizAiDesc: 'Écoutez 30 secondes et devinez si le morceau a été créé par une IA ou un humain.',
    quizEraDesc: 'Baroque, classique, romantique ou moderne : identifiez l’époque à l’écoute.', quizGenreDesc: '25 secondes de musique anonyme : choisissez le genre parmi quatre.',
    quizBlitzDesc: '10 secondes par extrait et un bonus de rapidité.', quizInstrumentDesc: 'Piano, cordes, orchestre ou électronique : qu’entendez-vous ?',
    quizChronologyDesc: 'Comparez deux œuvres et déterminez laquelle est la plus ancienne.',
    periodBaroque: 'Baroque', periodClassical: 'Classicisme', periodRomantic: 'Romantisme', periodModern: 'XXe siècle / Moderne',
    instrumentPiano: 'Piano', instrumentStrings: 'Violon / cordes', instrumentOrchestra: 'Orchestre symphonique',
    instrumentChamber: 'Ensemble de chambre / vents', instrumentElectronic: 'Synthétiseur / électronique',
    folk: 'Folk', blues: 'Blues', pop: 'Pop', quizOptionAi: 'IA', quizOptionHuman: 'Humain',
    quizQuestionComposer: 'Qui est le compositeur ?', quizQuestionAi: 'Qui a créé cette musique ?', quizQuestionEra: 'À quelle époque appartient cette œuvre ?',
    quizQuestionGenre: 'Quel est le genre de cet extrait ?', quizQuestionInstrument: 'Quel instrument ou formation entend-on ?',
    quizQuestionBlitzComposer: 'Compositeur en 10 secondes', quizQuestionBlitzGenre: 'Genre en 10 secondes',
    quizQuestionChronology: 'Laquelle des deux œuvres a été écrite en premier ?', quizQuestionOlder: 'Lequel des compositeurs est le plus âgé ?',
    quizBack: 'Tous les quiz', quizBest: 'Record', quizGames: 'Parties : {{count}}', quizNoRecord: 'Pas encore de score',
    quizLoading: 'Préparation de la musique…', quizUnavailable: 'Pas assez de morceaux disponibles pour ce mode.',
    quizUnavailableHint: 'Vérifiez votre connexion ou choisissez un autre mode.', quizStart: 'Commencer',
    quizHintKeyboard: '1–5 — répondre · Espace — pause', quizFinishedTitle: 'Quiz terminé',
    quizGreatResult: 'Belle oreille !', quizKeepListening: 'Continuez à vous entraîner', quizFinishedText: 'Bonnes réponses : {{correct}} sur {{total}}',
    quizScore: 'Points', quizAccuracy: 'Précision', quizRestart: 'Rejouer', quizQuestion: 'Question {{current}} sur {{total}}',
    quizRoundProgress: 'Progression du quiz', quizRound: 'Manche', quizStreak: 'Série', quizListening: 'Écoutez l’extrait',
    quizTimeLeft: 'Secondes restantes', quizPauseClip: 'Mettre l’extrait en pause', quizReplayClip: 'Réécouter', quizPlayClip: 'Lire l’extrait',
    quizAudioBlocked: 'Le navigateur attend un clic. Appuyez sur « Lire l’extrait ».', quizAudioError: 'Impossible de lire l’extrait. Essayez la question suivante.',
    quizCorrect: 'Bravo !', quizWrong: 'Raté', quizSpeedBonus: '+{{bonus}} pour la rapidité', quizCorrectAnswer: 'Bonne réponse : {{answer}}',
    quizFact: 'Fait historique', quizSource: 'Source', quizSourceLink: 'Source et licence', quizFinish: 'Voir le résultat',
    quizNext: 'Question suivante', quizSeconds: '{{count}} s', radioAutoplayHint: 'Si le navigateur bloque la lecture automatique, appuyez sur le bouton de lecture.',
    radioHeading: 'Radio AlexFlow', radioKicker: 'Radio', radioText: 'Des catalogues ouverts qui jouent sans interruption.',
    radioLiveBadge: '● LIVE', radioNow: 'À l’antenne', radioStations: 'Stations de radio', radioLiveStream: 'Flux en direct',
    radioStationAlexfm: 'Alex FM Live', radioStationAlexfmDesc: 'Le flux en direct d’Alex FM.',
    radioStationMix: 'AlexFlow Mix', radioStationMixDesc: 'Les tendances Audius sans interruption.',
    radioStationElectronic: 'Electronic / Synth', radioStationElectronicDesc: 'Électronique et synthétiseurs d’Audius.',
    radioStationJazz: 'Jazz & Lounge', radioStationJazzDesc: 'Jazz d’Audius et Incompetech.',
    radioStationClassical: 'Classical Flow', radioStationClassicalDesc: 'Classique de Wikimedia Commons et Musopen.',
    radioStationSuno: 'Suno AI Radio', radioStationSunoDesc: 'Morceaux IA de l’archive ouverte Suno.',
    radioNoTracks: 'Impossible de charger les morceaux de cette station.', radioPlaybackError: 'Impossible de lire le flux. Essayez le morceau suivant.',
    freepdNote: 'Musique FreePD dans le domaine public (CC0).', iaClassicalNote: 'Enregistrements classiques d’Internet Archive aux licences ouvertes vérifiées.',
    great78Note: 'Enregistrements historiques du Great 78 Project aux licences ouvertes vérifiées.',
  },
  de: {
    quizzes: 'Quiz', alexfm: 'Alex FM', login: 'Anmelden', authProfile: 'Profil', authGuest: 'Gast',
    authSyncIdle: 'Synchronisierung inaktiv', authSyncing: 'Bibliothek wird synchronisiert…', authSynced: 'Bibliothek synchronisiert',
    authSyncError: 'Synchronisierung fehlgeschlagen. Die lokale Bibliothek bleibt erhalten.', authOffline: 'Keine Verbindung. Melde dich später an — die lokale Bibliothek bleibt verfügbar.',
    authUnavailable: 'Die Anmeldung ist vorübergehend nicht erreichbar. Die Bibliothek funktioniert lokal.', authFailed: 'Anmeldung fehlgeschlagen. Bitte erneut versuchen.',
    loginTitle: 'Bei AlexFlow anmelden', loginSubtitle: 'Melde dich an, um Favoriten und Playlists zwischen Geräten zu synchronisieren.',
    logout: 'Abmelden', signingIn: 'Anmeldung…', signInGoogle: 'Mit Google anmelden', signInGooglePopup: 'Mit Google in einem neuen Fenster anmelden',
    authDiagnostics: 'Anmeldediagnose', authDiagStage: 'Schritt', authDiagCode: 'Code', authDiagMessage: 'Meldung',
    authDiagHelp: 'Falls die Anmeldung nicht abgeschlossen wird: In der Firebase Console → Authentication → Sign-in method Google aktivieren; unter Settings → Authorized domains alexflow.vercel.app und localhost hinzufügen; in Google Cloud muss die OAuth-Weiterleitungs-URI https://alexflow-5fed5.firebaseapp.com/__/auth/handler sein. Deaktiviere Drittanbieter-Cookie-Blocker oder versuche ein normales Fenster ohne Erweiterungen.',
    authStageChecking: 'Firebase-Sitzung wird geprüft…', authStageSignedIn: 'Angemeldet. Die Firebase-Sitzung ist aktiv.',
    authStageSignedOut: 'Keine aktive Sitzung. Du kannst dich mit Google anmelden.', authStageStartingRedirect: 'Weiterleitung zu Google…',
    authStageStartingPopup: 'Google-Fenster wird geöffnet…', authStageWaitingPopup: 'Warten auf den Abschluss der Google-Anmeldung…',
    authStagePopupClosed: 'Das Anmeldefenster wurde vor dem Abschluss geschlossen. Falls du es nicht geschlossen hast, hat der Browser die Übergabe möglicherweise blockiert — nutze die Anmeldung per Weiterleitung.',
    authStagePopupTimeout: 'Das Anmeldefenster hat innerhalb von 45 Sekunden kein Ergebnis geliefert. Prüfe Pop-up- und Cookie-Blocker oder nutze die Weiterleitung.',
    authStageRedirectTimeout: 'Die Weiterleitung hat nicht begonnen. Prüfe Blocker und versuche es erneut.',
    authStageError: 'Anmeldung fehlgeschlagen. Siehe Code und Meldung unten.', authStageOffline: 'Kein Netzwerk — Anmeldung bis zur Verbindung zurückgestellt.',
    authStageUnavailable: 'Firebase Auth ist in diesem Browser oder Netzwerk nicht verfügbar. Der Gastmodus ist aktiv.',
    authLocalNote: 'Ohne Konto bleibt alles in diesem Browser.', authSyncHint: 'Bei der Anmeldung werden Favoriten und Playlists mit der Cloud zusammengeführt.',
    quizHeading: 'Musikquiz', quizSubtitle: 'Teste dein musikalisches Gehör.', quizChoose: 'Spiel auswählen',
    quizKeyboardNote: '1–5 zum Antworten, Leertaste für Pause.',
    quizMetaComposer: 'Klassik · 30 s', quizMetaAi: 'KI / Mensch · 30 s', quizMetaEra: 'Epochen · 30 s', quizMetaGenre: 'Genres · 25 s',
    quizMetaBlitz: 'Tempo · 10 s', quizMetaInstrument: 'Instrumente · 30 s', quizMetaChronology: 'Chronologie · 25 s',
    quizComposer: 'Komponist in 30 Sekunden', quizAi: 'KI oder Mensch?', quizEra: 'Epoche erkennen', quizGenre: 'Genre blind',
    quizBlitz: 'Musik-Blitz', quizInstrument: 'Instrument oder Besetzung', quizChronology: 'Was war zuerst?',
    quizComposerDesc: 'Erkenne den Komponisten an einem 30-sekündigen Klassik-Ausschnitt.', quizAiDesc: 'Höre 30 Sekunden und entscheide, ob KI oder Mensch den Track gemacht hat.',
    quizEraDesc: 'Barock, Klassik, Romantik oder Moderne — bestimme die Epoche am Ausschnitt.', quizGenreDesc: '25 Sekunden Musik ohne Titel: Wähle das Genre aus vier Möglichkeiten.',
    quizBlitzDesc: '10 Sekunden pro Ausschnitt und Tempo-Bonus.', quizInstrumentDesc: 'Klavier, Streicher, Orchester oder Elektronik — was klingt da?',
    quizChronologyDesc: 'Vergleiche zwei Werke und bestimme, welches früher entstanden ist.',
    periodBaroque: 'Barock', periodClassical: 'Klassik', periodRomantic: 'Romantik', periodModern: '20. Jahrhundert / Moderne',
    instrumentPiano: 'Klavier', instrumentStrings: 'Violine / Streicher', instrumentOrchestra: 'Symphonieorchester',
    instrumentChamber: 'Kammerensemble / Bläser', instrumentElectronic: 'Synthesizer / Elektronik',
    folk: 'Folk', blues: 'Blues', pop: 'Pop', quizOptionAi: 'KI', quizOptionHuman: 'Mensch',
    quizQuestionComposer: 'Wer ist der Komponist?', quizQuestionAi: 'Wer hat diese Musik gemacht?', quizQuestionEra: 'Zu welcher Epoche gehört das Werk?',
    quizQuestionGenre: 'Welches Genre ist in diesem Ausschnitt zu hören?', quizQuestionInstrument: 'Welches Instrument oder welche Besetzung klingt?',
    quizQuestionBlitzComposer: 'Komponist in 10 Sekunden', quizQuestionBlitzGenre: 'Genre in 10 Sekunden',
    quizQuestionChronology: 'Welches der beiden Werke entstand früher?', quizQuestionOlder: 'Welcher Komponist ist älter?',
    quizBack: 'Alle Quiz', quizBest: 'Rekord', quizGames: 'Spiele: {{count}}', quizNoRecord: 'Noch kein Ergebnis',
    quizLoading: 'Musik wird vorbereitet…', quizUnavailable: 'Für diesen Modus konnten nicht genug Titel geladen werden.',
    quizUnavailableHint: 'Prüfe die Verbindung oder wähle einen anderen Modus.', quizStart: 'Spiel starten',
    quizHintKeyboard: '1–5 — Antwort · Leertaste — Pause', quizFinishedTitle: 'Quiz beendet',
    quizGreatResult: 'Gutes Gehör!', quizKeepListening: 'Weiter üben und nochmal versuchen', quizFinishedText: 'Richtige Antworten: {{correct}} von {{total}}',
    quizScore: 'Punkte', quizAccuracy: 'Genauigkeit', quizRestart: 'Nochmal spielen', quizQuestion: 'Frage {{current}} von {{total}}',
    quizRoundProgress: 'Quiz-Fortschritt', quizRound: 'Runde', quizStreak: 'Serie', quizListening: 'Ausschnitt anhören',
    quizTimeLeft: 'Verbleibende Sekunden', quizPauseClip: 'Ausschnitt pausieren', quizReplayClip: 'Nochmal anhören', quizPlayClip: 'Ausschnitt abspielen',
    quizAudioBlocked: 'Der Browser wartet auf einen Klick. Drücke „Ausschnitt abspielen“.', quizAudioError: 'Der Ausschnitt konnte nicht abgespielt werden. Versuche die nächste Frage.',
    quizCorrect: 'Richtig!', quizWrong: 'Leider falsch', quizSpeedBonus: '+{{bonus}} für Tempo', quizCorrectAnswer: 'Richtige Antwort: {{answer}}',
    quizFact: 'Historischer Fakt', quizSource: 'Quelle', quizSourceLink: 'Quelle und Lizenz', quizFinish: 'Ergebnis zeigen',
    quizNext: 'Nächste Frage', quizSeconds: '{{count}} s', radioAutoplayHint: 'Falls der Browser die Wiedergabe blockiert, drücke die Wiedergabetaste.',
    radioHeading: 'AlexFlow Radio', radioKicker: 'Radio', radioText: 'Offene Kataloge, die ohne Unterbrechung weiterspielen.',
    radioLiveBadge: '● LIVE', radioNow: 'Jetzt auf Sendung', radioStations: 'Radiosender', radioLiveStream: 'Livestream',
    radioStationAlexfm: 'Alex FM Live', radioStationAlexfmDesc: 'Der Alex-FM-Livestream.',
    radioStationMix: 'AlexFlow Mix', radioStationMixDesc: 'Audius-Trends ohne Unterbrechung.',
    radioStationElectronic: 'Electronic / Synth', radioStationElectronicDesc: 'Elektronik und Synthesizer von Audius.',
    radioStationJazz: 'Jazz & Lounge', radioStationJazzDesc: 'Jazz von Audius und Incompetech.',
    radioStationClassical: 'Classical Flow', radioStationClassicalDesc: 'Klassik von Wikimedia Commons und Musopen.',
    radioStationSuno: 'Suno AI Radio', radioStationSunoDesc: 'KI-Titel aus dem offenen Suno-Archiv.',
    radioNoTracks: 'Die Titel dieses Senders konnten nicht geladen werden.', radioPlaybackError: 'Der Stream konnte nicht abgespielt werden. Versuche den nächsten Titel.',
    freepdNote: 'Gemeinfreie FreePD-Musik (CC0).', iaClassicalNote: 'Klassik von Internet Archive mit geprüften offenen Lizenzen.',
    great78Note: 'Historische Aufnahmen des Great 78 Project mit geprüften offenen Lizenzen.',
  },
  es: {
    quizzes: 'Concursos', alexfm: 'Alex FM', login: 'Entrar', authProfile: 'Perfil', authGuest: 'Invitado',
    authSyncIdle: 'Sincronización inactiva', authSyncing: 'Sincronizando la biblioteca…', authSynced: 'Biblioteca sincronizada',
    authSyncError: 'No se pudo sincronizar. Tu biblioteca local está a salvo.', authOffline: 'Sin conexión. Entra más tarde — la biblioteca local sigue disponible.',
    authUnavailable: 'El inicio de sesión no está disponible temporalmente. La biblioteca funciona en local.', authFailed: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
    loginTitle: 'Entrar en AlexFlow', loginSubtitle: 'Inicia sesión para sincronizar favoritos y listas entre dispositivos.',
    logout: 'Salir', signingIn: 'Entrando…', signInGoogle: 'Entrar con Google', signInGooglePopup: 'Entrar con Google en una ventana nueva',
    authDiagnostics: 'Diagnóstico de inicio de sesión', authDiagStage: 'Etapa', authDiagCode: 'Código', authDiagMessage: 'Mensaje',
    authDiagHelp: 'Si el inicio de sesión no se completa: en Firebase Console → Authentication → Sign-in method activa Google; en Settings → Authorized domains añade alexflow.vercel.app y localhost; en Google Cloud la URI de redirección OAuth debe ser https://alexflow-5fed5.firebaseapp.com/__/auth/handler. Desactiva los bloqueadores de cookies de terceros o prueba una ventana normal sin extensiones.',
    authStageChecking: 'Comprobando la sesión de Firebase…', authStageSignedIn: 'Sesión iniciada. La sesión de Firebase está activa.',
    authStageSignedOut: 'No hay sesión activa. Puedes entrar con Google.', authStageStartingRedirect: 'Redirigiendo a Google…',
    authStageStartingPopup: 'Abriendo la ventana de Google…', authStageWaitingPopup: 'Esperando a que termine el inicio de sesión de Google…',
    authStagePopupClosed: 'La ventana de inicio de sesión se cerró antes de terminar. Si no la cerraste tú, el navegador puede haber bloqueado el resultado: prueba el inicio de sesión mediante redirección.',
    authStagePopupTimeout: 'La ventana de inicio de sesión no devolvió un resultado en 45 segundos. Revisa los bloqueadores de ventanas y cookies o usa la redirección.',
    authStageRedirectTimeout: 'La redirección no comenzó. Revisa los bloqueadores e inténtalo de nuevo.',
    authStageError: 'Error de inicio de sesión. Consulta el código y el mensaje abajo.', authStageOffline: 'Sin red: el inicio de sesión se pospone hasta que vuelvas a conectarte.',
    authStageUnavailable: 'Firebase Auth no está disponible en este navegador o red. El modo invitado está activo.',
    authLocalNote: 'Sin cuenta, todo se guarda solo en este navegador.', authSyncHint: 'Al iniciar sesión, tus favoritos y listas se combinan con la nube.',
    quizHeading: 'Concursos musicales', quizSubtitle: 'Pon a prueba tu oído musical.', quizChoose: 'Elige un juego',
    quizKeyboardNote: 'Usa 1–5 para responder y Espacio para pausar.',
    quizMetaComposer: 'Clásica · 30 s', quizMetaAi: 'IA / humano · 30 s', quizMetaEra: 'Épocas · 30 s', quizMetaGenre: 'Géneros · 25 s',
    quizMetaBlitz: 'Velocidad · 10 s', quizMetaInstrument: 'Instrumentos · 30 s', quizMetaChronology: 'Cronología · 25 s',
    quizComposer: 'Compositor en 30 segundos', quizAi: '¿IA o humano?', quizEra: 'Adivina la época', quizGenre: 'Género a ciegas',
    quizBlitz: 'Blitz musical', quizInstrument: 'Instrumento o conjunto', quizChronology: '¿Cuál fue antes?',
    quizComposerDesc: 'Adivina el compositor con un fragmento clásico de 30 segundos.', quizAiDesc: 'Escucha 30 segundos y decide si la pista la creó una IA o un humano.',
    quizEraDesc: 'Barroco, Clasicismo, Romanticismo o modernidad: identifica la época por el fragmento.', quizGenreDesc: '25 segundos de música sin título: elige el género entre cuatro.',
    quizBlitzDesc: '10 segundos por fragmento y bonus por rapidez.', quizInstrumentDesc: 'Piano, cuerdas, orquesta o electrónica: ¿qué escuchas?',
    quizChronologyDesc: 'Compara dos obras y determina cuál apareció antes.',
    periodBaroque: 'Barroco', periodClassical: 'Clasicismo', periodRomantic: 'Romanticismo', periodModern: 'Siglo XX / Modernidad',
    instrumentPiano: 'Piano', instrumentStrings: 'Violín / cuerdas', instrumentOrchestra: 'Orquesta sinfónica',
    instrumentChamber: 'Conjunto de cámara / vientos', instrumentElectronic: 'Sintetizador / electrónica',
    folk: 'Folk', blues: 'Blues', pop: 'Pop', quizOptionAi: 'IA', quizOptionHuman: 'Humano',
    quizQuestionComposer: '¿Quién es el compositor?', quizQuestionAi: '¿Quién creó esta música?', quizQuestionEra: '¿A qué época pertenece la obra?',
    quizQuestionGenre: '¿Qué género suena en este fragmento?', quizQuestionInstrument: '¿Qué instrumento o conjunto suena?',
    quizQuestionBlitzComposer: 'Compositor en 10 segundos', quizQuestionBlitzGenre: 'Género en 10 segundos',
    quizQuestionChronology: '¿Cuál de las dos obras se escribió antes?', quizQuestionOlder: '¿Cuál de los compositores es mayor?',
    quizBack: 'Todos los concursos', quizBest: 'Récord', quizGames: 'Partidas: {{count}}', quizNoRecord: 'Aún sin resultado',
    quizLoading: 'Preparando la música…', quizUnavailable: 'No se cargaron suficientes pistas para este modo.',
    quizUnavailableHint: 'Comprueba la conexión o elige otro modo.', quizStart: 'Empezar juego',
    quizHintKeyboard: '1–5 — responder · Espacio — pausa', quizFinishedTitle: 'Concurso terminado',
    quizGreatResult: '¡Buen oído!', quizKeepListening: 'Sigue practicando', quizFinishedText: 'Respuestas correctas: {{correct}} de {{total}}',
    quizScore: 'Puntos', quizAccuracy: 'Precisión', quizRestart: 'Jugar otra vez', quizQuestion: 'Pregunta {{current}} de {{total}}',
    quizRoundProgress: 'Progreso del concurso', quizRound: 'Ronda', quizStreak: 'Racha', quizListening: 'Escucha el fragmento',
    quizTimeLeft: 'Segundos restantes', quizPauseClip: 'Pausar fragmento', quizReplayClip: 'Escuchar otra vez', quizPlayClip: 'Reproducir fragmento',
    quizAudioBlocked: 'El navegador necesita un clic. Pulsa «Reproducir fragmento».', quizAudioError: 'No se pudo reproducir el fragmento. Prueba la siguiente pregunta.',
    quizCorrect: '¡Correcto!', quizWrong: 'No acertaste', quizSpeedBonus: '+{{bonus}} por velocidad', quizCorrectAnswer: 'Respuesta correcta: {{answer}}',
    quizFact: 'Dato histórico', quizSource: 'Fuente', quizSourceLink: 'Fuente y licencia', quizFinish: 'Ver resultado',
    quizNext: 'Siguiente pregunta', quizSeconds: '{{count}} s', radioAutoplayHint: 'Si el navegador bloqueó la reproducción automática, pulsa el botón de reproducción.',
    radioHeading: 'Radio AlexFlow', radioKicker: 'Radio', radioText: 'Catálogos abiertos que suenan sin parar.',
    radioLiveBadge: '● LIVE', radioNow: 'Ahora en directo', radioStations: 'Emisoras de radio', radioLiveStream: 'Emisión en directo',
    radioStationAlexfm: 'Alex FM Live', radioStationAlexfmDesc: 'La emisión en directo de Alex FM.',
    radioStationMix: 'AlexFlow Mix', radioStationMixDesc: 'Tendencias de Audius sin parar.',
    radioStationElectronic: 'Electronic / Synth', radioStationElectronicDesc: 'Electrónica y sintetizadores de Audius.',
    radioStationJazz: 'Jazz & Lounge', radioStationJazzDesc: 'Jazz de Audius e Incompetech.',
    radioStationClassical: 'Classical Flow', radioStationClassicalDesc: 'Clásica de Wikimedia Commons y Musopen.',
    radioStationSuno: 'Suno AI Radio', radioStationSunoDesc: 'Pistas de IA del archivo abierto de Suno.',
    radioNoTracks: 'No se pudieron cargar las pistas de esta emisora.', radioPlaybackError: 'No se pudo reproducir el flujo. Prueba con la siguiente pista.',
    freepdNote: 'Música FreePD en dominio público (CC0).', iaClassicalNote: 'Grabaciones clásicas de Internet Archive con licencias abiertas verificadas.',
    great78Note: 'Grabaciones históricas del Great 78 Project con licencias abiertas verificadas.',
  },
} as const;
