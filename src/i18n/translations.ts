import type { Language, ProductCondition } from '../types/marketplace.ts';

export const TRANSLATIONS: Record<
  Language,
  {
    nav: {
      home: string;
      catalog: string;
      categories: string;
      favorites: string;
      messages: string;
      profile: string;
      sell: string;
      signIn: string;
      myListings: string;
      admin: string;
    };
    hero: {
      eyebrow: string;
      title: string;
      subtitle: string;
      primaryCta: string;
      secondaryCta: string;
      searchPlaceholder: string;
      searchBtn: string;
    };
    home: {
      featuredTitle: string;
      featuredSubtitle: string;
      viewAll: string;
      categoriesTitle: string;
      categoriesSubtitle: string;
      trustTitle: string;
      trustSubtitle: string;
      trustPoints: { title: string; body: string }[];
    };
    catalog: {
      title: string;
      subtitle: string;
      allCategories: string;
      allCities: string;
      allConditions: string;
      minPrice: string;
      maxPrice: string;
      sortNewest: string;
      sortPriceAsc: string;
      sortPriceDesc: string;
      resultsCount: string;
      emptyTitle: string;
      emptyBody: string;
      resetFilters: string;
      includeSold: string;
      studentDeals: string;
      urgentOnly: string;
      bundlesOnly: string;
      filters: string;
    };
    product: {
      messageSeller: string;
      saveFavorite: string;
      savedFavorite: string;
      reportListing: string;
      verifiedStudent: string;
      sellerProfile: string;
      views: string;
      condition: string;
      city: string;
      location: string;
      soldLabel: string;
      similarTitle: string;
      reviewsTitle: string;
      leaveReview: string;
      ratingPlaceholder: string;
      submitReview: string;
      reportTitle: string;
      reportReason: string;
      reportDetails: string;
      submitReport: string;
      cancel: string;
      payViaQr: string;
      qrModalTitle: string;
      qrModalSubtitle: string;
      qrAmountLabel: string;
      rotateOn: string;
      rotatePaused: string;
      dragOrClickAngle: string;
      resetView: string;
      mode3dModel: string;
      mode3dPrism: string;
      drag3dHint: string;
      studentDiscountBadge: string;
      studentPrice: string;
      urgentBadge: string;
      bundleBadge: string;
    };
    publish: {
      title: string;
      subtitle: string;
      steps: string[];
      takePhoto: string;
      chooseGallery: string;
      capture: string;
      closeCamera: string;
      uploadHint: string;
      productTitle: string;
      description: string;
      priceKgs: string;
      category: string;
      condition: string;
      city: string;
      locationDetail: string;
      paymentQrLabel: string;
      paymentQrHint: string;
      uploadQrBtn: string;
      useProfileQr: string;
      removeQr: string;
      autoRotateLabel: string;
      dealsSectionTitle: string;
      studentDiscountLabel: string;
      noDiscount: string;
      urgentLabel: string;
      bundleLabel: string;
      nextStep: string;
      prevStep: string;
      publishNow: string;
      publishing: string;
      previewTitle: string;
      signInRequired: string;
    };
    messages: {
      title: string;
      emptyList: string;
      selectThread: string;
      placeholder: string;
      send: string;
      attachImage: string;
      unread: string;
      makeOffer: string;
      offerTitle: string;
      offerSubtitle: string;
      offerAmountLabel: string;
      sendOffer: string;
      offerNotePlaceholder: string;
      offerPending: string;
      offerAccepted: string;
      offerDeclined: string;
      acceptOffer: string;
      declineOffer: string;
      payAgreedQr: string;
      proposedPrice: string;
      backToChats: string;
    };
    profile: {
      title: string;
      editProfile: string;
      saveChanges: string;
      verifyStudent: string;
      verifiedActive: string;
      verificationPending: string;
      university: string;
      studentIdNote: string;
      submitVerification: string;
      myListings: string;
      markSold: string;
      markActive: string;
      deleteListing: string;
      logOut: string;
      appearance: string;
      language: string;
      darkMode: string;
      lightMode: string;
    };
    auth: {
      loginTitle: string;
      loginSubtitle: string;
      registerTitle: string;
      registerSubtitle: string;
      fullName: string;
      email: string;
      password: string;
      city: string;
      universityOptional: string;
      studentToggle: string;
      loginButton: string;
      registerButton: string;
      noAccount: string;
      haveAccount: string;
    };
    admin: {
      title: string;
      overview: string;
      users: string;
      listings: string;
      reports: string;
      categories: string;
      totalUsers: string;
      verifiedStudents: string;
      totalListings: string;
      activeProducts: string;
      soldProducts: string;
      reportedProducts: string;
    };
    conditions: Record<ProductCondition, string>;
    pwa: {
      installApp: string;
      installIos: string;
      guideTitle: string;
      iosStep1: string;
      iosStep2: string;
      browserStep1: string;
      browserStep2: string;
      offlineBanner: string;
      notificationsTitle: string;
      notificationsHint: string;
      notificationsEnabled: string;
      enableNotifications: string;
      notificationsBlocked: string;
    };
    common: {
      kgs: string;
      loading: string;
      errorRetry: string;
      back: string;
    };
  }
> = {
  en: {
    nav: {
      home: 'Home',
      catalog: 'Catalog',
      categories: 'Categories',
      favorites: 'Favorites',
      messages: 'Messages',
      profile: 'Profile',
      sell: 'Sell Item',
      signIn: 'Sign In',
      myListings: 'My Listings',
      admin: 'Admin',
    },
    hero: {
      eyebrow: 'Bishkek · Osh · Karakol · Campus Verified',
      title: 'The student marketplace built for Kyrgyzstan.',
      subtitle: 'Buy and sell verified laptops, phones, textbooks, and campus essentials directly with students across AUCA, Manas, KSTU, KRSU, and OshSU.',
      primaryCta: 'Browse Catalog',
      secondaryCta: 'Publish Listing',
      searchPlaceholder: 'Search MacBook, textbooks, bicycle, Bishkek...',
      searchBtn: 'Search',
    },
    home: {
      featuredTitle: 'Latest Campus Listings',
      featuredSubtitle: 'Freshly posted electronics, textbooks, and everyday essentials in KGS.',
      viewAll: 'View full catalog',
      categoriesTitle: 'Browse by Category',
      categoriesSubtitle: 'Ten focused categories tailored to university life across Kyrgyzstan.',
      trustTitle: 'Direct student-to-student trade, verified.',
      trustSubtitle: 'Built for smartphone publishing, local campus meetups, and transparent moderation.',
      trustPoints: [
        {
          title: '01. Verified Student Identities',
          body: 'University students verify campus status to earn a trusted verification mark across listings and chat.',
        },
        {
          title: '02. Five-Step Mobile Publishing',
          body: 'Capture photos directly from your camera, compress automatically, preview your card, and publish in seconds.',
        },
        {
          title: '03. Real-Time Buyer & Seller Chat',
          body: 'Instant Socket.IO messaging with image sharing, unread counters, and clear meetup coordination.',
        },
      ],
    },
    catalog: {
      title: 'Marketplace Catalog',
      subtitle: 'Filter active listings by category, city, condition, and KGS price range.',
      allCategories: 'All Categories',
      allCities: 'All Cities',
      allConditions: 'Any Condition',
      minPrice: 'Min KGS',
      maxPrice: 'Max KGS',
      sortNewest: 'Newest First',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      resultsCount: 'listings found',
      emptyTitle: 'No matching listings',
      emptyBody: 'Adjust your search terms or clear active price and category filters.',
      resetFilters: 'Reset Filters',
      includeSold: 'Show sold items',
      studentDeals: 'Student Deals',
      urgentOnly: 'Urgent',
      bundlesOnly: 'Bundles',
      filters: 'Filters',
    },
    product: {
      messageSeller: 'Message Seller',
      saveFavorite: 'Save to Favorites',
      savedFavorite: 'Saved in Favorites',
      reportListing: 'Report Listing',
      verifiedStudent: 'Verified Student',
      sellerProfile: 'View Seller Profile',
      views: 'views',
      condition: 'Condition',
      city: 'City',
      location: 'Meetup Location',
      soldLabel: 'Sold',
      similarTitle: 'Similar Listings Nearby',
      reviewsTitle: 'Ratings & Reviews',
      leaveReview: 'Rate this listing',
      ratingPlaceholder: 'Share condition accuracy or meetup experience...',
      submitReview: 'Post Review',
      reportTitle: 'Report Listing',
      reportReason: 'Reason',
      reportDetails: 'Additional details (optional)',
      submitReport: 'Submit Report',
      cancel: 'Cancel',
      payViaQr: 'Buy via Payment QR',
      qrModalTitle: 'Scan Seller Payment QR',
      qrModalSubtitle: 'Pay directly via MBank, O!Money, Optima24, or Elcart QR and confirm in chat.',
      qrAmountLabel: 'Amount to pay',
      rotateOn: '360° Spin',
      rotatePaused: 'Paused',
      dragOrClickAngle: 'Drag to rotate photo · Scroll to zoom',
      resetView: 'Reset',
      mode3dModel: '360° Photo',
      mode3dPrism: 'Photo HD',
      drag3dHint: '360°',
      studentDiscountBadge: 'Students',
      studentPrice: 'Student Price',
      urgentBadge: 'Urgent',
      bundleBadge: 'Bundle',
    },
    publish: {
      title: 'Publish a Listing',
      subtitle: 'Upload photos from camera or gallery, attach your payment QR, and go live immediately.',
      steps: ['Photos', 'Upload', 'Details', 'Preview', 'Publish'],
      takePhoto: 'Open Camera',
      chooseGallery: 'Select Photos',
      capture: 'Capture Photo',
      closeCamera: 'Close Camera',
      uploadHint: 'JPEG, PNG, or WebP up to 6 photos. Automatically compressed before upload.',
      productTitle: 'Listing Title',
      description: 'Description',
      priceKgs: 'Price (KGS)',
      category: 'Category',
      condition: 'Condition',
      city: 'City',
      locationDetail: 'Campus or Neighborhood',
      paymentQrLabel: 'Payment QR Code for Buyers (Optional)',
      paymentQrHint: 'Upload your MBank / O!Money / Elcart QR image so buyers can scan and pay immediately.',
      uploadQrBtn: 'Upload QR Image',
      useProfileQr: 'Use Saved Profile QR',
      removeQr: 'Remove QR',
      autoRotateLabel: 'Enable 360° rotating product showcase',
      dealsSectionTitle: 'Student Deals & Tags',
      studentDiscountLabel: 'Discount for verified students',
      noDiscount: 'None',
      urgentLabel: 'Urgent sale (moving / quick deal)',
      bundleLabel: 'Dorm / multi-item bundle',
      nextStep: 'Continue',
      prevStep: 'Back',
      publishNow: 'Publish Listing',
      publishing: 'Publishing...',
      previewTitle: 'Listing Preview',
      signInRequired: 'Sign in or create a free account to publish listings to the marketplace.',
    },
    messages: {
      title: 'Messages',
      emptyList: 'No conversations yet. Open any listing and tap Message Seller to start chatting.',
      selectThread: 'Select a conversation to view messages.',
      placeholder: 'Write a message...',
      send: 'Send',
      attachImage: 'Attach Photo',
      unread: 'unread',
      makeOffer: 'Offer Price',
      offerTitle: 'Propose Your Price',
      offerSubtitle: 'Pick a quick discount or enter your own KGS offer for the seller.',
      offerAmountLabel: 'Your Offer (KGS)',
      sendOffer: 'Send Offer',
      offerNotePlaceholder: 'Optional note (e.g. can pick up today at campus)...',
      offerPending: 'Offer Pending',
      offerAccepted: 'Offer Accepted',
      offerDeclined: 'Declined',
      acceptOffer: 'Accept',
      declineOffer: 'Decline',
      payAgreedQr: 'Pay Agreed Price via QR',
      proposedPrice: 'Price Offer',
      backToChats: 'Chats',
    },
    profile: {
      title: 'Account & Profile',
      editProfile: 'Profile Details',
      saveChanges: 'Save Profile',
      verifyStudent: 'Student Verification',
      verifiedActive: 'Verified Student Badge Active',
      verificationPending: 'Verification Pending Admin Review',
      university: 'University / College',
      studentIdNote: 'Student ID or .kg Email Note',
      submitVerification: 'Request Verification',
      myListings: 'Manage My Listings',
      markSold: 'Mark as Sold',
      markActive: 'Relist Active',
      deleteListing: 'Remove',
      logOut: 'Sign Out',
      appearance: 'Appearance',
      language: 'Language',
      darkMode: 'Dark',
      lightMode: 'Light',
    },
    auth: {
      loginTitle: 'Sign in to StudentMarket KG',
      loginSubtitle: 'Access your listings, saved favorites, and real-time conversations.',
      registerTitle: 'Create your account',
      registerSubtitle: 'Join students and residents buying and selling across Kyrgyzstan.',
      fullName: 'Full Name',
      email: 'Email Address',
      password: 'Password',
      city: 'City',
      universityOptional: 'University or College (optional)',
      studentToggle: 'Request Verified Student Badge',
      loginButton: 'Sign In',
      registerButton: 'Create Account',
      noAccount: 'Need an account? Register',
      haveAccount: 'Already registered? Sign in',
    },
    admin: {
      title: 'Administration Console',
      overview: 'Overview',
      users: 'Users & Verification',
      listings: 'Listings',
      reports: 'Reports',
      categories: 'Categories',
      totalUsers: 'Total Users',
      verifiedStudents: 'Verified Students',
      totalListings: 'Total Listings',
      activeProducts: 'Active Products',
      soldProducts: 'Sold Products',
      reportedProducts: 'Open Reports',
    },
    conditions: {
      NEW: 'New',
      LIKE_NEW: 'Like New',
      GOOD: 'Good',
      FAIR: 'Fair',
    },
    pwa: {
      installApp: 'Install App',
      installIos: 'Add to iPhone',
      guideTitle: 'Install StudentMarket KG',
      iosStep1: 'Tap the Share button in Safari toolbar',
      iosStep2: 'Scroll down and tap "Add to Home Screen".',
      browserStep1: 'Open your browser menu (⋮ or ⋯).',
      browserStep2: 'Tap "Install App" or "Add to Home Screen".',
      offlineBanner: 'Offline Mode — Showing cached listings',
      notificationsTitle: 'App & Notifications',
      notificationsHint: 'Get instant alerts when buyers or sellers message you.',
      notificationsEnabled: 'Message alerts enabled',
      enableNotifications: 'Enable Alerts',
      notificationsBlocked: 'Blocked in browser settings',
    },
    common: {
      kgs: 'KGS',
      loading: 'Loading...',
      errorRetry: 'Retry',
      back: 'Back',
    },
  },
  ru: {
    nav: {
      home: 'Главная',
      catalog: 'Каталог',
      categories: 'Категории',
      favorites: 'Избранное',
      messages: 'Сообщения',
      profile: 'Профиль',
      sell: 'Продать',
      signIn: 'Войти',
      myListings: 'Мои товары',
      admin: 'Админ',
    },
    hero: {
      eyebrow: 'Бишкек · Ош · Каракол · Проверенные студенты',
      title: 'Студенческий маркетплейс для всего Кыргызстана.',
      subtitle: 'Покупайте и продавайте ноутбуки, телефоны, учебники и вещи для учёбы напрямую у студентов АУЦА, Манаса, КГТУ, КРСУ и ОшГУ.',
      primaryCta: 'Открыть каталог',
      secondaryCta: 'Подать объявление',
      searchPlaceholder: 'Поиск: MacBook, учебники, велосипед, Бишкек...',
      searchBtn: 'Найти',
    },
    home: {
      featuredTitle: 'Свежие объявления',
      featuredSubtitle: 'Актуальная техника, учебники и повседневные товары в сомах (KGS).',
      viewAll: 'Весь каталог',
      categoriesTitle: 'Категории товаров',
      categoriesSubtitle: 'Десять продуманных разделов для учёбы, общежития и города.',
      trustTitle: 'Безопасные сделки между студентами.',
      trustSubtitle: 'Публикация со смартфона за пару шагов, живой чат и модерация.',
      trustPoints: [
        {
          title: '01. Верификация студентов',
          body: 'Студенты подтверждают свой вуз и получают специальный значок доверия в профиле и карточках.',
        },
        {
          title: '02. Публикация в 5 шагов',
          body: 'Снимайте на камеру или выбирайте фото из галереи со сжатием и предпросмотром перед публикацией.',
        },
        {
          title: '03. Чат в реальном времени',
          body: 'Мгновенные сообщения на Socket.IO, отправка фото и индикаторы непрочитанных диалогов.',
        },
      ],
    },
    catalog: {
      title: 'Каталог товаров',
      subtitle: 'Фильтруйте объявления по категории, городу, состоянию и цене в KGS.',
      allCategories: 'Все категории',
      allCities: 'Все города',
      allConditions: 'Любое состояние',
      minPrice: 'От (KGS)',
      maxPrice: 'До (KGS)',
      sortNewest: 'Сначала новые',
      sortPriceAsc: 'Сначала дешевле',
      sortPriceDesc: 'Сначала дороже',
      resultsCount: 'объявлений',
      emptyTitle: 'Ничего не найдено',
      emptyBody: 'Измените поисковый запрос или сбросьте фильтры цены и категории.',
      resetFilters: 'Сбросить фильтры',
      includeSold: 'Показать проданные',
      studentDeals: 'Скидки студентам',
      urgentOnly: 'Срочно',
      bundlesOnly: 'Наборы',
      filters: 'Фильтры',
    },
    product: {
      messageSeller: 'Написать продавцу',
      saveFavorite: 'В избранное',
      savedFavorite: 'В избранном',
      reportListing: 'Пожаловаться',
      verifiedStudent: 'Проверенный студент',
      sellerProfile: 'Профиль продавца',
      views: 'просмотров',
      condition: 'Состояние',
      city: 'Город',
      location: 'Место встречи',
      soldLabel: 'Продано',
      similarTitle: 'Похожие объявления',
      reviewsTitle: 'Оценки и отзывы',
      leaveReview: 'Оставить отзыв',
      ratingPlaceholder: 'Опишите точность описания или опыт встречи...',
      submitReview: 'Опубликовать отзыв',
      reportTitle: 'Жалоба на объявление',
      reportReason: 'Причина',
      reportDetails: 'Подробности (необязательно)',
      submitReport: 'Отправить жалобу',
      cancel: 'Отмена',
      payViaQr: 'Купить по QR-коду',
      qrModalTitle: 'QR-код продавца для оплаты',
      qrModalSubtitle: 'Отсканируйте через MBank, O!Money, Optima24 или Elcart QR и подтвердите в чате.',
      qrAmountLabel: 'Сумма к оплате',
      rotateOn: 'Вращение 360°',
      rotatePaused: 'Пауза',
      dragOrClickAngle: 'Вращайте фото · Колёсико — масштаб',
      resetView: 'Сброс',
      mode3dModel: 'Фото 360°',
      mode3dPrism: 'Фото HD',
      drag3dHint: '360°',
      studentDiscountBadge: 'Студентам',
      studentPrice: 'Цена для студентов',
      urgentBadge: 'Срочно',
      bundleBadge: 'Набор',
    },
    publish: {
      title: 'Новое объявление',
      subtitle: 'Загрузите фото, прикрепите QR-код для оплаты, укажите цену в KGS и опубликуйте сразу.',
      steps: ['Фото', 'Загрузка', 'Детали', 'Проверка', 'Публикация'],
      takePhoto: 'Открыть камеру',
      chooseGallery: 'Выбрать фото',
      capture: 'Сделать снимок',
      closeCamera: 'Закрыть камеру',
      uploadHint: 'JPEG, PNG или WebP, до 6 фото. Автоматическое сжатие перед отправкой.',
      productTitle: 'Название товара',
      description: 'Описание',
      priceKgs: 'Цена (KGS)',
      category: 'Категория',
      condition: 'Состояние',
      city: 'Город',
      locationDetail: 'Кампус или район',
      paymentQrLabel: 'QR-код для покупки (необязательно)',
      paymentQrHint: 'Загрузите фото своего QR-кода (MBank / O!Money / Elcart), чтобы покупатель мог сразу оплатить.',
      uploadQrBtn: 'Загрузить QR-код',
      useProfileQr: 'Взять QR из профиля',
      removeQr: 'Удалить QR',
      autoRotateLabel: 'Включить вращение товара (360° показ)',
      dealsSectionTitle: 'Студенческие акции и метки',
      studentDiscountLabel: 'Скидка проверенным студентам',
      noDiscount: 'Без скидки',
      urgentLabel: 'Срочная продажа',
      bundleLabel: 'Набор / комплект (общежитие)',
      nextStep: 'Далее',
      prevStep: 'Назад',
      publishNow: 'Опубликовать',
      publishing: 'Публикация...',
      previewTitle: 'Предпросмотр объявления',
      signInRequired: 'Войдите или зарегистрируйтесь, чтобы размещать объявления.',
    },
    messages: {
      title: 'Сообщения',
      emptyList: 'Диалогов пока нет. Откройте товар и нажмите «Написать продавцу».',
      selectThread: 'Выберите диалог слева.',
      placeholder: 'Напишите сообщение...',
      send: 'Отправить',
      attachImage: 'Прикрепить фото',
      unread: 'новых',
      makeOffer: 'Предложить цену',
      offerTitle: 'Предложить свою цену',
      offerSubtitle: 'Выберите быструю скидку или укажите свою сумму в KGS.',
      offerAmountLabel: 'Ваша цена (KGS)',
      sendOffer: 'Отправить предложение',
      offerNotePlaceholder: 'Комментарий (например: могу забрать сегодня в кампусе)...',
      offerPending: 'Ожидает ответа',
      offerAccepted: 'Принято',
      offerDeclined: 'Отклонено',
      acceptOffer: 'Принять',
      declineOffer: 'Отклонить',
      payAgreedQr: 'Оплатить по QR',
      proposedPrice: 'Предложение цены',
      backToChats: 'Чаты',
    },
    profile: {
      title: 'Профиль и настройки',
      editProfile: 'Данные профиля',
      saveChanges: 'Сохранить',
      verifyStudent: 'Верификация студента',
      verifiedActive: 'Значок проверенного студента активен',
      verificationPending: 'Заявка на проверке у администратора',
      university: 'Университет / Колледж',
      studentIdNote: 'Номер студенческого или .kg почта',
      submitVerification: 'Отправить заявку',
      myListings: 'Управление объявлениями',
      markSold: 'Отметить проданным',
      markActive: 'Вернуть в активные',
      deleteListing: 'Удалить',
      logOut: 'Выйти',
      appearance: 'Тема оформления',
      language: 'Язык',
      darkMode: 'Тёмная',
      lightMode: 'Светлая',
    },
    auth: {
      loginTitle: 'Вход в StudentMarket KG',
      loginSubtitle: 'Управляйте объявлениями, избранным и чатами в реальном времени.',
      registerTitle: 'Регистрация аккаунта',
      registerSubtitle: 'Покупайте и продавайте товары среди студентов Кыргызстана.',
      fullName: 'Имя и фамилия',
      email: 'Электронная почта',
      password: 'Пароль',
      city: 'Город',
      universityOptional: 'Вуз или колледж (необязательно)',
      studentToggle: 'Запросить значок проверенного студента',
      loginButton: 'Войти',
      registerButton: 'Зарегистрироваться',
      noAccount: 'Нет аккаунта? Регистрация',
      haveAccount: 'Уже есть аккаунт? Войти',
    },
    admin: {
      title: 'Панель администратора',
      overview: 'Обзор',
      users: 'Пользователи',
      listings: 'Объявления',
      reports: 'Жалобы',
      categories: 'Категории',
      totalUsers: 'Пользователей',
      verifiedStudents: 'Верифицировано',
      totalListings: 'Всего товаров',
      activeProducts: 'Активных',
      soldProducts: 'Проданных',
      reportedProducts: 'Открытых жалоб',
    },
    conditions: {
      NEW: 'Новое',
      LIKE_NEW: 'Как новое',
      GOOD: 'Хорошее',
      FAIR: 'Удовлетворительное',
    },
    pwa: {
      installApp: 'Установить приложение',
      installIos: 'На экран iPhone',
      guideTitle: 'Установка StudentMarket KG',
      iosStep1: 'Нажмите кнопку «Поделиться» в нижней панели Safari',
      iosStep2: 'Прокрутите вниз и нажмите «На экран „Домой“».',
      browserStep1: 'Откройте меню браузера (⋮ или ⋯).',
      browserStep2: 'Выберите «Установить приложение» или «На главный экран».',
      offlineBanner: 'Офлайн-режим — показаны сохранённые объявления',
      notificationsTitle: 'Приложение и уведомления',
      notificationsHint: 'Получайте мгновенные оповещения о новых сообщениях.',
      notificationsEnabled: 'Уведомления о чатах включены',
      enableNotifications: 'Включить уведомления',
      notificationsBlocked: 'Заблокировано в настройках браузера',
    },
    common: {
      kgs: 'KGS',
      loading: 'Загрузка...',
      errorRetry: 'Повторить',
      back: 'Назад',
    },
  },
  ky: {
    nav: {
      home: 'Башкы',
      catalog: 'Каталог',
      categories: 'Категориялар',
      favorites: 'Тандалмалар',
      messages: 'Билдирүүлөр',
      profile: 'Профиль',
      sell: 'Сатуу',
      signIn: 'Кирүү',
      myListings: 'Менин товарларым',
      admin: 'Админ',
    },
    hero: {
      eyebrow: 'Бишкек · Ош · Каракол · Текшерилген студенттер',
      title: 'Кыргызстандын студенттик маркетплейси.',
      subtitle: 'АУЦА, Манас, КМТУ, КРСУ жана ОшМУ студенттеринен ноутбуктарды, телефондорду, китептерди жана керектүү буюмдарды түз сатып алыңыз же сатыңыз.',
      primaryCta: 'Каталогду көрүү',
      secondaryCta: 'Жарыя берүү',
      searchPlaceholder: 'Издөө: MacBook, китептер, велосипед, Бишкек...',
      searchBtn: 'Издөө',
    },
    home: {
      featuredTitle: 'Жаңы жарыялар',
      featuredSubtitle: 'Кыргыз сому (KGS) менен актуалдуу техника, окуу куралдары жана буюмдар.',
      viewAll: 'Толук каталог',
      categoriesTitle: 'Категориялар боюнча',
      categoriesSubtitle: 'Студенттик жашоо үчүн ыңгайлаштырылган он негизги бөлүм.',
      trustTitle: 'Студенттер ортосундагы ишенимдүү соода.',
      trustSubtitle: 'Смартфондон тез жарыя кошуу, реалдуу убакыттагы чат жана модерация.',
      trustPoints: [
        {
          title: '01. Текшерилген студенттер',
          body: 'Студенттер окуу жайын тастыктап, бардык жарыяларында атайын ишеним белгисин алышат.',
        },
        {
          title: '02. 5 кадамда жарыя берүү',
          body: 'Камерадан сүрөткө тартып же галереядан тандап, кысып, алдын ала көрүп дароо жарыялаңыз.',
        },
        {
          title: '03. Түз эфирдеги чат',
          body: 'Socket.IO аркылуу тез билдирүү алмашуу, сүрөт жөнөтүү жана жолугушууну макулдашуу.',
        },
      ],
    },
    catalog: {
      title: 'Товарлар каталогу',
      subtitle: 'Категория, шаар, абалы жана KGS баасы боюнча чыпкалаңыз.',
      allCategories: 'Бардык категориялар',
      allCities: 'Бардык шаарлар',
      allConditions: 'Бардык абалдар',
      minPrice: 'Мин KGS',
      maxPrice: 'Макс KGS',
      sortNewest: 'Жаңылары алдыда',
      sortPriceAsc: 'Арзандан кымбатка',
      sortPriceDesc: 'Кымбаттан арзанга',
      resultsCount: 'жарыя табылды',
      emptyTitle: 'Эч нерсе табылган жок',
      emptyBody: 'Издөө сөзүн өзгөртүңүз же баа менен категория чыпкаларын тазалаңыз.',
      resetFilters: 'Чыпканы тазалоо',
      includeSold: 'Сатылгандарды көрсөтүү',
      studentDeals: 'Студенттерге арзандатуу',
      urgentOnly: 'Шашылыш',
      bundlesOnly: 'Топтомдор',
      filters: 'Чыпкалар',
    },
    product: {
      messageSeller: 'Сатуучуга жазуу',
      saveFavorite: 'Тандалмага кошуу',
      savedFavorite: 'Тандалмада',
      reportListing: 'Даттануу',
      verifiedStudent: 'Текшерилген студент',
      sellerProfile: 'Сатуучунун профили',
      views: 'көрүү',
      condition: 'Абалы',
      city: 'Шаар',
      location: 'Жолугушуу жери',
      soldLabel: 'Сатылды',
      similarTitle: 'Окшош жарыялар',
      reviewsTitle: 'Баалар жана пикирлер',
      leaveReview: 'Пикир калтыруу',
      ratingPlaceholder: 'Товардын абалы же жолугушуу тууралуу жазыңыз...',
      submitReview: 'Пикир жөнөтүү',
      reportTitle: 'Жарыяга даттануу',
      reportReason: 'Себеби',
      reportDetails: 'Кошумча маалымат',
      submitReport: 'Даттануу жөнөтүү',
      cancel: 'Жокко чыгаруу',
      payViaQr: 'QR-код аркылуу сатып алуу',
      qrModalTitle: 'Сатуучунун төлөм QR-коду',
      qrModalSubtitle: 'MBank, O!Money, Optima24 же Elcart QR аркылуу сканерлеп, чатта тастыктаңыз.',
      qrAmountLabel: 'Төлөнүүчү сумма',
      rotateOn: '360° Айлануу',
      rotatePaused: 'Токтотуу',
      dragOrClickAngle: 'Сүрөттү айлантып көрүңүз',
      resetView: 'Башына',
      mode3dModel: 'Сүрөт 360°',
      mode3dPrism: 'Сүрөт HD',
      drag3dHint: '360°',
      studentDiscountBadge: 'Студенттерге',
      studentPrice: 'Студенттик баа',
      urgentBadge: 'Шашылыш',
      bundleBadge: 'Топтом',
    },
    publish: {
      title: 'Жарыя жайгаштыруу',
      subtitle: 'Сүрөт жана сатып алуу QR-кодуңузду жүктөп, KGS баасын жазып дароо жарыялаңыз.',
      steps: ['Сүрөттөр', 'Жүктөө', 'Маалымат', 'Көрүү', 'Жарыялоо'],
      takePhoto: 'Камераны ачуу',
      chooseGallery: 'Сүрөт тандоо',
      capture: 'Сүрөткө тартуу',
      closeCamera: 'Камераны жабуу',
      uploadHint: 'JPEG, PNG же WebP, 6 сүрөткө чейин. Автоматтык түрдө кысылат.',
      productTitle: 'Товардын аталышы',
      description: 'Сүрөттөмө',
      priceKgs: 'Баасы (KGS)',
      category: 'Категория',
      condition: 'Абалы',
      city: 'Шаар',
      locationDetail: 'Кампус же район',
      paymentQrLabel: 'Сатып алуу үчүн QR-код (милдеттүү эмес)',
      paymentQrHint: 'Кардар дароо сатып алышы үчүн MBank / O!Money / Elcart QR-кодуңузду жүктөңүз.',
      uploadQrBtn: 'QR-код жүктөө',
      useProfileQr: 'Профилдеги QR колдонуу',
      removeQr: 'QR өчүрүү',
      autoRotateLabel: 'Жүктөлгөн буюмду айлантып көрсөтүү (360°)',
      dealsSectionTitle: 'Студенттик арзандатуу жана белгилер',
      studentDiscountLabel: 'Текшерилген студенттерге арзандатуу',
      noDiscount: 'Жок',
      urgentLabel: 'Шашылыш сатылат',
      bundleLabel: 'Жатакана / бир нече буюм топтому',
      nextStep: 'Улантуу',
      prevStep: 'Артка',
      publishNow: 'Жарыялоо',
      publishing: 'Жарыяланууда...',
      previewTitle: 'Алдын ала көрүү',
      signInRequired: 'Жарыя берүү үчүн аккаунтка кириңиз же катталыңыз.',
    },
    messages: {
      title: 'Билдирүүлөр',
      emptyList: 'Азырынча сүйлөшүүлөр жок. Товарды ачып «Сатуучуга жазуу» баскычын басыңыз.',
      selectThread: 'Сүйлөшүүнү тандаңыз.',
      placeholder: 'Билдирүү жазыңыз...',
      send: 'Жөнөтүү',
      attachImage: 'Сүрөт кошуу',
      unread: 'окулбаган',
      makeOffer: 'Баа сунуштоо',
      offerTitle: 'Өз бааңызды сунуштаңыз',
      offerSubtitle: 'Даяр арзандатууну тандаңыз же KGS менен өз бааңызды жазыңыз.',
      offerAmountLabel: 'Сиздин сунуш (KGS)',
      sendOffer: 'Сунуш жөнөтүү',
      offerNotePlaceholder: 'Кошумча жазуу (мисалы: бүгүн кампустан алып кетем)...',
      offerPending: 'Жооп күтүлүүдө',
      offerAccepted: 'Макул болду',
      offerDeclined: 'Баш тартылды',
      acceptOffer: 'Макул болуу',
      declineOffer: 'Баш тартуу',
      payAgreedQr: 'Макулдашылган бааны QR менен төлөө',
      proposedPrice: 'Баа сунушу',
      backToChats: 'Чаттар',
    },
    profile: {
      title: 'Профиль жана жөндөөлөр',
      editProfile: 'Профиль маалыматы',
      saveChanges: 'Сактоо',
      verifyStudent: 'Студенттик текшерүү',
      verifiedActive: 'Текшерилген студент белгиси активдүү',
      verificationPending: 'Админ тарабынан текшерилүүдө',
      university: 'Университет / Колледж',
      studentIdNote: 'Студенттик билет же .kg почта',
      submitVerification: 'Сурам жөнөтүү',
      myListings: 'Менин жарыяларым',
      markSold: 'Сатылды деп белгилөө',
      markActive: 'Кайра активдештирүү',
      deleteListing: 'Өчүрүү',
      logOut: 'Чыгуу',
      appearance: 'Көрүнүшү',
      language: 'Тил',
      darkMode: 'Караңгы',
      lightMode: 'Жарык',
    },
    auth: {
      loginTitle: 'StudentMarket KG кирүү',
      loginSubtitle: 'Жарыяларыңызга, тандалмаларга жана билдирүүлөргө кириңиз.',
      registerTitle: 'Аккаунт түзүү',
      registerSubtitle: 'Кыргызстан боюнча студенттер менен коопсуз соода кылыңыз.',
      fullName: 'Аты-жөнү',
      email: 'Электрондук почта',
      password: 'Сыр сөз',
      city: 'Шаар',
      universityOptional: 'Университет же колледж (милдеттүү эмес)',
      studentToggle: 'Текшерилген студент белгисин суроо',
      loginButton: 'Кирүү',
      registerButton: 'Катталуу',
      noAccount: 'Аккаунтуңуз жокпу? Катталуу',
      haveAccount: 'Аккаунтуңуз барбы? Кирүү',
    },
    admin: {
      title: 'Администратор панели',
      overview: 'Жалпы көрсөткүчтөр',
      users: 'Колдонуучулар',
      listings: 'Жарыялар',
      reports: 'Даттануулар',
      categories: 'Категориялар',
      totalUsers: 'Колдонуучулар',
      verifiedStudents: 'Текшерилгендер',
      totalListings: 'Баардык жарыялар',
      activeProducts: 'Активдүү',
      soldProducts: 'Сатылган',
      reportedProducts: 'Ачык даттануулар',
    },
    conditions: {
      NEW: 'Жаңы',
      LIKE_NEW: 'Жаңыдай',
      GOOD: 'Жакшы',
      FAIR: 'Орточо',
    },
    pwa: {
      installApp: 'Тиркемени орнотуу',
      installIos: 'iPhone экранына кошуу',
      guideTitle: 'StudentMarket KG орнотуу',
      iosStep1: 'Safari панелиндеги «Бөлүшүү» баскычын басыңыз',
      iosStep2: 'Ылдый жылдырып «Башкы экранга кошуу» тандаңыз.',
      browserStep1: 'Браузер менюсун ачыңыз (⋮ же ⋯).',
      browserStep2: '«Тиркемени орнотуу» же «Башкы экранга кошуу» басыңыз.',
      offlineBanner: 'Офлайн режим — сакталган жарыялар көрсөтүлүүдө',
      notificationsTitle: 'Тиркеме жана билдирүүлөр',
      notificationsHint: 'Сатуучу же кардар жазганда дароо кабар алыңыз.',
      notificationsEnabled: 'Билдирүүлөр күйгүзүлгөн',
      enableNotifications: 'Билдирүүлөрдү күйгүзүү',
      notificationsBlocked: 'Браузер жөндөөсүндө өчүрүлгөн',
    },
    common: {
      kgs: 'KGS',
      loading: 'Жүктөлүүдө...',
      errorRetry: 'Кайра аракет',
      back: 'Артка',
    },
  },
};

export const KG_CITIES = ['Bishkek', 'Osh', 'Karakol', 'Jalal-Abad', 'Naryn', 'Talas', 'Tokmok'];
