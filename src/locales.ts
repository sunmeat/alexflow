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
