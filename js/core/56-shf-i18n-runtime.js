
(function () {
  "use strict";
  var root = document.documentElement;
  var arToEn = {
    "محاضرات مرتبة":"Organized lectures", "حسب صفك الدراسي":"By your grade", "اختبارات تفاعلية":"Interactive quizzes", "تعرف نتيجتك بعدها":"See your result after", "تقدمك واضح":"Clear progress", "تعرف وصلت لفين":"Know where you are", "المحاضرات":"Lectures", "متابعة التقدم":"Progress",
    "الصفحة الرئيسية للكورسات":"Courses home", "تبديل الوضع الليلي/الصباحي":"Toggle dark/light mode", "تبديل الوضع الليلي والنهاري":"Toggle dark and light mode",
    "الإشعارات":"Notifications", "الحساب":"Account", "تسجيل الخروج":"Sign out", "لوحة التحكم":"Admin dashboard", "دخول / حساب جديد":"Sign in / Create account",
    "الكورسات":"Courses", "العودة":"Back", "رجوع":"Back", "إغلاق":"Close", "حفظ":"Save", "حفظ التغييرات":"Save changes", "إلغاء":"Cancel", "حذف":"Delete", "تعديل":"Edit",
    "إضافة":"Add", "إضافة ملاحظة":"Add note", "حفظ الملاحظة":"Save note", "إلغاء":"Cancel", "إضافة مهمة":"Add task", "مهام هذه المحاضرة":"Tasks for this lecture",
    "ملاحظاتي على المحاضرة":"My lecture notes", "مذاكرتك في مكانها":"Your study notes, all in one place", "اكتب مهمة للمراجعة أو الواجب":"Add a review or homework task",
    "المحاضرة":"Lecture", "محتويات المحاضرة":"Lecture contents", "العودة إلى المنهج":"Back to course", "واجهتني مشكلة في المحاضرة":"Report a lecture problem",
    "إضافة إلى المفضلة":"Add to favorites", "إزالة من المفضلة":"Remove from favorites", "تشغيل":"Play", "إيقاف":"Pause", "التالي":"Next", "السابق":"Previous",
    "تم الحفظ":"Saved", "تم بنجاح":"Done", "حدث خطأ":"Something went wrong", "جارٍ التحميل":"Loading", "لا توجد بيانات":"No data available", "لا يوجد محتوى":"No content available",
    "الطلاب":"Students", "الفيديوهات":"Videos", "الإعدادات / الحماية":"Settings / Security", "الإعدادات":"Settings", "الحماية":"Security", "المنصة":"Platform",
    "الصف":"Grade", "اسم المجموعة":"Group name", "إنشاء المجموعة":"Create group", "تحديث عضوية الطالب":"Update student membership", "المجموعة":"Group", "هاتف الطالب":"Student phone",
    "إضافة للمجموعة":"Add to group", "إزالة من المجموعة":"Remove from group", "العودة للموقع":"Back to site", "العودة إلى الموقع":"Back to site", "اسم الطالب":"Student name",
    "رقم الهاتف":"Phone number", "كلمة المرور":"Password", "تأكيد":"Confirm", "متابعة":"Continue", "إرسال":"Send", "بحث":"Search", "عرض":"View", "فتح":"Open",
    "إعادة المحاولة":"Try again", "نعم":"Yes", "لا":"No", "ملاحظاتي":"My notes", "الملاحظات":"Notes", "المهام":"Tasks", "الواجبات":"Assignments",
    "الاختبارات":"Quizzes", "النتائج":"Results", "الاشتراكات":"Subscriptions", "التنبيهات":"Alerts", "الإعلانات":"Announcements", "الصفحة الرئيسية":"Home",
    "دخول":"Sign in", "إنشاء حساب":"Create account", "نسيت كلمة المرور؟":"Forgot password?", "الاسم":"Name", "البريد الإلكتروني":"Email", "مطلوب":"Required",
    "عرض المزيد":"Show more", "عرض أقل":"Show less", "تم الإرسال":"Sent", "تم الحذف":"Deleted", "تم التحديث":"Updated", "اختر":"Select", "اختر المجموعة":"Select a group",
    "اختر الطالب":"Select a student", "المجموعات":"Groups", "العودة إلى المنصة":"Back to platform", "عرض الإعداد المطّبق":"View applied setting", "مفعلة":"Enabled", "متوقفة":"Disabled",
    "الوضع الفاتح":"Light mode", "الوضع الداكن":"Dark mode", "عربي":"Arabic", "English":"English", "اللغة":"Language", "ملء الشاشة":"Fullscreen", "خروج من ملء الشاشة":"Exit fullscreen",
    "← الكورسات":"← Courses", "الصفحات الرسمية الخاصة بينا 💚":"Our official pages 💚", "تابعنا يا صديقي على صفحاتنا الرسمية وانضم لجروب صفك":"Follow our official pages and join your class group",
    "💬 جروبات الواتساب":"💬 WhatsApp groups", "واتساب تانية إعدادي بنين":"Grade 8 boys WhatsApp group", "واتساب تانية إعدادي بنات":"Grade 8 girls WhatsApp group",
    "واتساب تالتة إعدادي بنين":"Grade 9 boys WhatsApp group", "واتساب تالتة إعدادي بنات":"Grade 9 girls WhatsApp group", "واتساب أولى ثانوي بنين":"Grade 10 boys WhatsApp group",
    "واتساب أولى ثانوي بنات":"Grade 10 girls WhatsApp group", "واتساب تانية ثانوي بنين":"Grade 11 boys WhatsApp group", "واتساب تانية ثانوي بنات":"Grade 11 girls WhatsApp group",
    "📘 فيسبوك":"📘 Facebook", "جروب الفيسبوك":"Facebook group", "صفحة الفيسبوك":"Facebook page", "✈️ تليجرام":"✈️ Telegram", "تليجرام الشخصي":"Teacher's Telegram", "جروب التليجرام":"Telegram group",
    "▶️ يوتيوب":"▶️ YouTube", "قناة اليوتيوب":"YouTube channel", "محاضرات التوحيد":"Tawheed lectures", "محاضرات التفسير":"Tafsir lectures", "محاضرات الفقه الشافعي":"Shafi'i fiqh lectures", "محاضرات الحديث":"Hadith lectures",
    "المراجعات":"Reviews", "جدولي الأسبوعي":"My weekly schedule", "اختبار حفظ سورة آل عمران":"Surah Al Imran memorization test", "الأذكار والقرآن الكريم":"Adhkar and Quran",
    "الأستاذ أبو بكر الشافعي":"Mr. Abu Bakr Al-Shafi'i", "مستر أبو بكر الشافعي":"Mr. Abu Bakr Al-Shafi'i", "أهلاً بيك":"Welcome", "في منصة الشافعي الصغير":"to Al-Shafi'i Al-Saghir Platform",
    "الأول":"First", "الثاني":"Second", "الثالث":"Third", "كورس الصف الأول الثانوي":"Grade 10 course", "كورس الصف الثاني الثانوي":"Grade 11 course", "كورس الصف الثالث الثانوي":"Grade 12 course",
    "درس":"Lesson", "وقت الشرح":"Lesson time", "خلّي الشرعي يبقى مادتك المضمونة معانا على المنصة!":"Make religious studies your strongest subject with us!", "حابب":"Want to", "تعرفنا":"know us", "الدعم الفني":"Technical support",
    "معاك دعم فني على مدار اليوم، عشان نحل مشاكلك ونرد على استفساراتك في أسرع وقت.":"Our support team is available all day to solve problems and answer your questions.",
    "التدريب والامتحانات":"Practice and exams", "هندربك على كل فروع المواد الشرعية بامتحانات دورية، وتشوف نتيجتك بعد كل امتحان.":"Practice every branch of religious studies with regular exams and see your results after each one.",
    "جودة الشرح":"Lesson quality", "فيديوهات بجودة عالية وشرح مبسط تقدر تشوفها وتراجعها في أي وقت ومن أي مكان.":"High-quality videos with clear explanations, available to watch and review anytime, anywhere.",
    "تفتكر هنا ليه ..؟":"Why study with us?", "الكورسات المتاحة":"Available courses", "أهلاً بيك!":"Welcome!", "المرحلة الثانوية":"Secondary stage", "المرحلة الإعدادية":"Preparatory stage",
    "منصة الشافعي الصغير — جميع الحقوق محفوظة":"Al-Shafi'i Al-Saghir Platform — All rights reserved", "حساب جديد":"Create account", "تسجيل دخول":"Sign in", "تصفّح كزائر":"Continue as guest",
    "ادخل على حسابك برقم الهاتف وكلمة السر اللي سجّلت بيهم قبل كده":"Sign in with the phone number and password you registered with", "اختر اللي يناسبك:":"Choose an option:", "تسجيل دخول عادي":"Standard sign in",
    "برقم الهاتف وكلمة السر":"With phone number and password", "اعمل حسابك في دقيقة واحدة":"Create your account in one minute", "متابعة التصفح كزائر":"Continue browsing as a guest", "❓ شرح الخانات":"❓ Field guide",
    "الاسم (ثلاثي):":"Name (three parts):", "رقم ولي الأمر:":"Parent/guardian phone:", "المحافظة:":"Governorate:", "اختر المحافظة":"Select governorate", "القاهرة":"Cairo", "الجيزة":"Giza", "الأسكندرية":"Alexandria",
    "الدقهلية":"Dakahlia", "البحر الأحمر":"Red Sea", "البحيرة":"Beheira", "الفيوم":"Fayoum", "الغربية":"Gharbia", "الإسماعيلية":"Ismailia", "المنوفية":"Monufia", "المنيا":"Minya", "القليوبية":"Qalyubia",
    "الوادي الجديد":"New Valley", "السويس":"Suez", "أسوان":"Aswan", "أسيوط":"Assiut", "بني سويف":"Beni Suef", "بورسعيد":"Port Said", "دمياط":"Damietta", "الشرقية":"Sharqia", "جنوب سيناء":"South Sinai",
    "كفر الشيخ":"Kafr El Sheikh", "مطروح":"Matrouh", "قنا":"Qena", "الأقصر":"Luxor", "سوهاج":"Sohag", "شمال سيناء":"North Sinai", "هل أنت من مصر؟":"Are you in Egypt?", "نعم، من مصر":"Yes, I am in Egypt",
    "اختر الصف الدراسي:":"Select your grade:", "اختر الصف الدراسي":"Select your grade", "الصف الأول الإعدادي":"Grade 7", "الصف الثاني الإعدادي":"Grade 8", "الصف الثالث الإعدادي":"Grade 9", "الصف الأول الثانوي":"Grade 10", "الصف الثاني الثانوي":"Grade 11", "الصف الثالث الثانوي":"Grade 12",
    "رقم هاتف الطالب:":"Student phone number:", "كلمة السر:":"Password:", "تأكيد كلمة السر:":"Confirm password:", "أوافق على الشروط والأحكام الخاصة بالمستر والمنصة":"I agree to the teacher's and platform's terms and conditions", "قراءة الشروط":"Read terms",
    "الحساب شخصي للطالب، ويُمنع مشاركة بيانات الدخول مع أي شخص.":"The account is personal. Do not share your sign-in details.", "يُمنع تسجيل أو تصوير أو نشر أي محاضرة أو ملف من المنصة.":"Recording, photographing, or sharing platform lectures and files is prohibited.",
    "البيانات المسجلة (الاسم ورقم الطالب وولي الأمر) يجب أن تكون صحيحة.":"Registered details (student and guardian names and phone numbers) must be accurate.", "للمنصة متابعة تقدّم الطالب وإبلاغ ولي الأمر عند التأخر.":"The platform may track student progress and notify the guardian if progress falls behind.",
    "الالتزام بالأدب في التعليقات والرسائل.":"Be respectful in comments and messages.", "مخالفة الشروط تعرّض الحساب للإيقاف.":"Violating these terms may result in account suspension.", "نسيت كلمة السر؟":"Forgot your password?", "اضغط هنا لاسترجاعها":"Tap here to reset it",
    "دخول المنصة":"Sign in to the platform", "ليس لديك حساب؟ حساب جديد":"No account? Create one", "مرحباً بك في منصة الشافعي الصغير":"Welcome to Al-Shafi'i Al-Saghir Platform", "تغيير كلمة المرور":"Change password",
    "كلمة المرور القديمة:":"Current password:", "كلمة المرور الجديدة:":"New password:", "تأكيد كلمة المرور الجديدة:":"Confirm new password:", "استرجاع كلمة السر":"Reset password", "اكتب رقم هاتفك والإيميل المسجل في حسابك.":"Enter the phone number and email address registered to your account.",
    "إرسال الكود":"Send code", "لو البيانات مطابقة لحسابك هيوصلك كود من 6 أرقام خلال دقيقة (راجع البريد المزعج Spam). الكود صالح 10 دقائق.":"If the details match your account, a 6-digit code will arrive within a minute. Check spam. The code is valid for 10 minutes.",
    "الكود:":"Code:", "تأكيد الكود":"Verify code", "✔ تم التأكد. اختر كلمة السر الجديدة:":"✔ Verified. Choose a new password:", "كلمة السر الجديدة:":"New password:", "حفظ كلمة السر":"Save password", "تم تغيير كلمة السر بنجاح.":"Password changed successfully.", "سجّل دخولك الآن بكلمة السر الجديدة.":"Sign in now with your new password.",
    "ضع كود التفعيل":"Enter activation code", "ضع كود التفعيل:":"Enter activation code:", "تفعيل الكورس الآن":"Activate course", "ملخص المنصة":"Platform overview", "الأكواد":"Codes", "مس أروى":"Ms. Arwa", "مس ملاك":"Ms. Malak",
    "عنوان اختياري":"Optional title", "نوع الملاحظة":"Note type", "ملاحظة":"Note", "مهمة":"Task", "سؤال":"Question", "تعريف":"Definition", "معلومة":"Information", "الملاحظة":"Note", "واتساب المستر":"Teacher WhatsApp",
    "اختبار التركيز 🧠":"Focus check 🧠", "هل ما زلت تتابع المحاضرة بتركيز؟ أجب عن السؤال لمتابعة الشرح:":"Are you still following the lecture? Answer to continue:", "الإجابة غير صحيحة، حاول مجدداً":"Incorrect answer. Try again.", "متابعة الشرح ✅":"Continue lecture ✅",
    "حان الآن وقت صلاة":"It is prayer time", "قم للصلاة وأكمل المحاضرة بعد الصلاة":"Pause for prayer and resume the lecture afterward", "حاضر، هقوم أصلي 🕌":"Okay, I will pray 🕌", "تفعيل الأكواد":"Activate codes", "اضغط للتواصل":"Tap to contact", "الدعم العلمي":"Academic support",
    "↩ العودة للخلف":"↩ Go back", "💧 المساعد الشافعي الصغير":"💧 Al-Shafi'i assistant", "جاري التحميل...":"Loading...", "ابدأ المحادثة 🚀":"Start chat 🚀", "↩️ القائمة الرئيسية":"↩️ Main menu",
    "+٤٠٠٠":"+4,000", "أبو بكر الشافعي":"Abu Bakr Al-Shafi'i", "البريد الإلكتروني:":"Email:", "التفسير بيتشرح آية بآية بلغة سهلة، مع ربط المعاني بمواضع الامتحان.":"Tafsir is explained verse by verse in clear language, with links to exam topics.",
    "التوحيد بيتعرض بترتيب واضح وأسئلة تدريبية تثبّت كل درس.":"Tawheed is presented in a clear sequence with practice questions for every lesson.", "الحديث بيتقسم لخطوات: السند، المتن، الفوائد، فتحفظه وتفهمه في نفس الوقت.":"Hadith is taught step by step: chain, text, and lessons, helping you memorize and understand.",
    "الدخول":"Sign in", "الشافعي الصغير":"Al-Shafi'i Al-Saghir", "اقرأ":"Read", "عِلم":"Knowledge", "فِقه":"Fiqh", "ق":"Q", "ن":"N", "١":"1", "٢":"2", "٣":"3", "تسجيل":"Register",
    "تسجيل الدخول":"Sign in", "منصة الشافعي الصغير":"Al-Shafi'i Al-Saghir Platform", "منصة الشافعي الصغير | أستاذ أبو بكر الشافعي":"Al-Shafi'i Al-Saghir Platform | Mr. Abu Bakr Al-Shafi'i",
    "منصة الشافعي الصغير — دروس ومراجعات واختبارات تفاعلية":"Al-Shafi'i Al-Saghir Platform — Lessons, reviews, and interactive quizzes", "منصة":"Platform", "..؟":"..?", "تم":"Done", "طالب":"Student",
    "تُحفظ البيانات على هذا المتصفح والجهاز فقط، وتبقى بعد تسجيل الخروج. لن تنتقل إلى جهاز آخر، وقد تُحذف عند مسح بيانات المتصفح.":"Notes and tasks are stored only in this browser on this device, and remain after sign-out. They do not transfer to another device and may be removed when browser data is cleared.",
    "مستر أبو بكر الشافعي بيبسّط الفقه بأمثلة من الحياة، فتفهم الحكم ومعه سببه.":"Mr. Abu Bakr Al-Shafi'i explains fiqh with everyday examples so you understand each ruling and its reason.",
    "⚙️ لوحة التحكم":"⚙️ Admin dashboard", "👤 الحساب":"👤 Account", "🔐 دخول / حساب جديد":"🔐 Sign in / Create account", "🚪 تسجيل الخروج":"🚪 Sign out", "🤍 صلّ على محمد 🤍":"🤍 Send blessings upon Muhammad 🤍",
    "رحلتك داخل المنصة":"Your learning journey", "من أول خطوة إلى متابعة تقدمك":"From your first step to tracking your progress", "مرّر لتتعرف على طريقة الدراسة وما ستجده في كل مرحلة.":"Scroll to explore how to study and what you will find at each stage.", "مراحل الرحلة":"Journey stages", "استمر في التمرير":"Keep scrolling",
    "إجراء غير معروف":"Unknown action", "إعداد الميزة غير صالح.":"Invalid feature configuration.", "اكتب إيميل صحيح من Gmail أو Outlook أو Hotmail أو Yahoo أو iCloud.":"Enter a valid Gmail, Outlook, Hotmail, Yahoo, or iCloud email address.",
    "اكتب اسم مجموعة وصفًا صحيحًا.":"Enter a valid group name and description.", "اكتب الملاحظة وتأكد من المحاضرة.":"Enter a note and select the lecture.", "اكتب وصفًا قصيرًا للمهمة.":"Enter a short task description.",
    "البيانات غير مطابقة لبيانات الحساب. راجع الأرقام والمحافظة والصف وحاول مرة أخرى.":"The details do not match this account. Check the phone numbers, governorate, and grade, then try again.",
    "الحساب غير موجود":"Account not found", "الرقم الجديد مستخدم أو محظور":"The new number is already in use or blocked", "الصف غير صحيح.":"Invalid grade.", "الطالب أو المجموعة غير موجود.":"Student or group not found.", "الطالب غير موجود":"Student not found", "الطالب غير موجود.":"Student not found.", "المجموعة غير موجودة.":"Group not found.", "الميزة غير صحيحة.":"Invalid feature.",
    "انتهت الجلسة، سجّل الدخول مرة أخرى.":"Your session expired. Sign in again.", "انتهت جلسة لوحة التحكم":"The admin session expired", "انتهت جلسة لوحة التحكم بسبب عدم النشاط":"The admin session expired due to inactivity", "انتهت صلاحية الطلب، ابدأ من جديد.":"The request expired. Start again.", "انتهت صلاحية هذا الكود":"This code has expired",
    "تاريخ غير صحيح":"Invalid date", "تعذر إنشاء الحساب حالياً، تواصل مع الإدارة.":"We could not create the account right now. Contact the administrator.", "تعذر الاتصال الآن.":"Could not connect right now.", "تعذر الاتصال بخدمة الإدارة مؤقتًا.":"The admin service is temporarily unavailable.", "تعذر تنفيذ الطلب":"Could not complete the request", "تعذر جلب الاشتراكات.":"Could not load subscriptions.",
    "تم إيقاف المحاولات مؤقتاً، حاول بعد قليل.":"Attempts are temporarily paused. Try again shortly.", "تم الخروج من عرض لوحة التحكم":"You left the admin dashboard", "تم تسجيل دخول إلى لوحة التحكم":"Signed in to the admin dashboard", "تم حذف هذا الحساب من قبل الإدارة.":"This account was deleted by an administrator.", "تم حظر هذا الحساب من قبل الإدارة. للاستفسار تواصل مع الدعم.":"This account was blocked by an administrator. Contact support for help.", "تم مسح الأجهزة المسجلة":"Registered devices were cleared",
    "جدول غير معروف":"Unknown table", "جلسة إدارية انتهت بعد غياب النشاط":"Admin session ended after inactivity", "جهاز لوحي":"Tablet", "حدّث الصفحة واسترجع كلمة السر بالإيميل.":"Refresh the page and reset your password by email.", "حسابك مفعّل بالفعل":"Your account is already active", "رقم الهاتف أو كلمة السر غير صحيحة":"Incorrect phone number or password", "رقم الهاتف الجديد مسجل لحساب آخر":"The new phone number belongs to another account", "رقم الهاتف غير صحيح":"Invalid phone number", "رقم الهاتف مسجل بالفعل مسبقاً!":"This phone number is already registered!", "رقم غير صحيح":"Invalid number", "صف غير صحيح":"Invalid grade", "طلب غير صحيح":"Invalid request", "طلب غير معروف":"Unknown request", "طلب كبير جداً":"Request is too large", "غير مصرح":"Unauthorized", "غير معروف":"Unknown", "غير مفعل":"Inactive", "قائمة المهام غير مفعلة لهذا الحساب.":"Tasks are not enabled for this account.",
    "كلمة السر غير صحيحة":"Incorrect password", "كلمة السر يجب ألا تقل عن 6 أحرف.":"Password must be at least 6 characters.", "كلمة المرور القديمة غير صحيحة":"Current password is incorrect", "كمبيوتر":"Computer", "كود التفعيل غير صحيح أو غير موجود":"Activation code is invalid or missing", "كود التفعيل غير صحيح لهذا الكورس":"Activation code is invalid for this course", "لا يمكن حظر حساب الأدمن":"An admin account cannot be blocked", "لحماية حسابك: سجّل الخروج ثم ادخل مرة أخرى، وبعدها عدّل بياناتك.":"To protect your account, sign out and back in before editing your details.", "للتأكيد اكتب كلمة السر":"Enter your password to confirm", "لم نعثر على الملاحظة.":"Note not found.", "لم نعثر على المهمة.":"Task not found.", "لم يصل رد الخدمة.":"The service did not respond.",
    "مؤمَّن":"Secured", "متاح":"Available", "محاولات كثيرة خاطئة، انتظر 10 دقائق ثم حاول مرة أخرى.":"Too many failed attempts. Wait 10 minutes, then try again.", "محاولات كثيرة خاطئة، حاول مرة أخرى بعد 10 دقائق":"Too many failed attempts. Try again in 10 minutes.", "محاولات كثيرة، حاول بعد دقيقة":"Too many attempts. Try again in one minute.", "محاولة دخول فاشلة إلى لوحة التحكم":"Failed admin sign-in attempt", "محذوف":"Deleted", "محظور":"Blocked", "مسؤول المنصة":"Platform administrator", "مستعمل":"Used", "مشغول مؤقتاً، حاول بعد لحظات":"Temporarily busy. Try again shortly.", "مشفّرة 🔒":"Encrypted 🔒", "مفعل":"Enabled", "ميزة ملاحظات المحاضرة غير مفعلة لهذا الحساب.":"Lecture notes are not enabled for this account.", "هاتف":"Phone", "هذا الكود تم استخدامه مسبقاً":"This code has already been used", "هذا الكود تم استخدامه مسبقاً من قبل طالب آخر!":"This code was already used by another student!", "هذا الكورس مدفوع ويحتاج كود تفعيل.":"This is a paid course and requires an activation code.", "وصلت للحد الأقصى للملاحظات.":"You reached the notes limit.", "وصلت للحد الأقصى للمهام المفتوحة.":"You reached the open tasks limit."
  };
  var enToAr = Object.create(null); Object.keys(arToEn).forEach(function (k) { enToAr[arToEn[k]] = k; });
  var excluded = "SCRIPT,STYLE,TEXTAREA,INPUT,CODE,PRE";
  function mapText(value, lang) {
    var lead = (value.match(/^\s*/) || [""])[0], tail = (value.match(/\s*$/) || [""])[0];
    var core = value.slice(lead.length, value.length - tail.length);
    var dict = lang === "en" ? arToEn : enToAr;
    if (Object.prototype.hasOwnProperty.call(dict, core)) return lead + dict[core] + tail;
    var out = core;
    Object.keys(dict).filter(function (k) { return k.length >= 4 && out.indexOf(k) !== -1; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) { out = out.split(k).join(dict[k]); });
    return out === core ? value : lead + out + tail;
  }
  function translate(rootNode, lang) {
    var scope = rootNode && rootNode.nodeType === 1 ? rootNode : document.body;
    if (!scope || scope.closest(excluded) || scope.closest("[contenteditable=true]")) return;
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var p = node.parentElement;
      if (!p || p.closest(excluded) || p.closest("[contenteditable=true]") || p.closest(".lp-t,.lecture-title,.subject-title,.course-title,#pvLectureTitle,#courseTitle,#studentNameDisplay,#shfNoteList,#shfTaskList")) return;
      node.nodeValue = mapText(node.nodeValue, lang);
    });
    scope.querySelectorAll("[title],[placeholder],[aria-label]").forEach(function (el) {
      if (el.closest(excluded) || el.closest("[contenteditable=true]")) return;
      ["title","placeholder","aria-label"].forEach(function (a) { if (el.hasAttribute(a)) el.setAttribute(a, mapText(el.getAttribute(a), lang)); });
    });
  }
  function syncButtons() {
    var lang = root.lang === "en" ? "en" : "ar", lb = document.getElementById("langBtn");
    if (lb) { lb.textContent = lang === "en" ? "عربي" : "EN"; lb.title = lang === "en" ? "Switch language to Arabic" : "Switch language to English"; lb.setAttribute("aria-label", lb.title); }
    if (typeof window.updateThemeBtn === "function") window.updateThemeBtn();
  }
  function autoDataDirection() {
    document.querySelectorAll(".lecture-title,.lp-t,.subject-title,.course-title,#courseTitle,#pvLectureTitle,#studentNameDisplay").forEach(function (el) { el.setAttribute("dir", "auto"); });
  }
  window.setPlatformLanguage = function (lang) {
    lang = lang === "en" ? "en" : "ar";
    root.lang = lang; root.dir = lang === "en" ? "ltr" : "rtl"; root.dataset.lang = lang;
    try { localStorage.setItem("shafeei_language", lang); } catch (_) {}
    autoDataDirection(); translate(document.body, lang); syncButtons();
    window.dispatchEvent(new CustomEvent("shf:languagechange", { detail:{ language:lang } }));
  };
  window.toggleLanguage = function () { window.setPlatformLanguage(root.lang === "en" ? "ar" : "en"); };
  window.toggleTheme = function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next; try { localStorage.setItem("shafeei_theme", next); } catch (_) {}
    syncButtons(); window.dispatchEvent(new CustomEvent("shf:themechange", { detail:{ theme:next } }));
  };
  function init() {
    root.lang = root.dataset.lang === "en" ? "en" : "ar";
    root.dir = root.lang === "en" ? "ltr" : "rtl";
    autoDataDirection(); translate(document.body, root.lang); syncButtons();
    if (window.MutationObserver) {
      var pending = false;
      new MutationObserver(function (records) {
        if (pending) return; pending = true;
        requestAnimationFrame(function () {
          pending = false; if (root.lang !== "en") return;
          records.forEach(function (r) {
            if (r.type === "characterData") {
              var p = r.target.parentElement;
              if (p && !p.closest(excluded) && !p.closest("[contenteditable=true],.lp-t,.lecture-title,.subject-title,.course-title,#pvLectureTitle,#courseTitle,#studentNameDisplay,#shfNoteList,#shfTaskList")) r.target.nodeValue = mapText(r.target.nodeValue, "en");
            }
            r.addedNodes && r.addedNodes.forEach(function (node) {
              if (node.nodeType === 1) translate(node, "en");
              else if (node.nodeType === 3) { var p = node.parentElement; if (p && !p.closest(excluded) && !p.closest("[contenteditable=true],.lp-t,.lecture-title,.subject-title,.course-title,#pvLectureTitle,#courseTitle,#studentNameDisplay,#shfNoteList,#shfTaskList")) node.nodeValue = mapText(node.nodeValue, "en"); }
            });
          });
        });
      }).observe(document.body, { childList:true, subtree:true, characterData:true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true }); else init();
})();
