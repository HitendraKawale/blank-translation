# Benchmark results

Measured on Apple M2, 8 cores, 16 GB, Darwin 27.0.0, Node 24.19.0, on 2026-12-27. Written by `pnpm bench`; see the README next to this folder for what each number means.

## nllb

Model: `Xenova/nllb-200-distilled-600M`.

"Translated": texts the model took; the rest go to the next model in the list or wait for a person. "Accepted": saved without review. "Accepted but wrong": accepted by the checker, yet a check below failed, so it would ship.

| Language | Translated | Accepted | Checks passed | Accepted but wrong | chrF general | chrF legal |
| --- | --- | --- | --- | --- | --- | --- |
| ar | 91% (61/67) | 76% (51/67) | 73% (45/62) | 9 of 51 | 53.1 |  |
| de | 91% (61/67) | 76% (51/67) | 78% (57/73) | 9 of 51 | 61.0 | 64.3 |
| es | 84% (56/67) | 69% (46/67) | 71% (50/70) | 11 of 46 | 55.0 | 71.1 |
| fr | 84% (56/67) | 70% (47/67) | 79% (55/70) | 10 of 47 | 68.3 | 69.6 |
| hi | 93% (62/67) | 73% (49/67) | 78% (49/63) | 8 of 49 | 56.3 |  |
| ja | 93% (62/67) | 79% (53/67) | 65% (45/69) | 13 of 53 | 28.7 |  |
| ko | 93% (62/67) | 78% (52/67) | 59% (41/69) | 16 of 52 | 30.9 |  |
| pl | 91% (61/67) | 76% (51/67) | 78% (57/73) | 9 of 51 | 49.8 | 65.6 |
| ru | 93% (62/67) | 75% (50/67) | 83% (60/72) | 6 of 50 | 53.3 |  |
| zh | 93% (62/67) | 75% (50/67) | 74% (51/69) | 9 of 50 | 21.7 |  |

### Cost

Rates come from the reference sentences, after the model is loaded. Load time is paid once per run and language. Wall time depends on what else the machine is doing; CPU time is the steadier number. A language whose wall time is far above the others with a similar CPU time was slowed by other work.

| Language | Load, s | Wall s per 1,000 characters | CPU s per 1,000 characters | Peak memory, MB | Model on disk, MB |
| --- | --- | --- | --- | --- | --- |
| ar | 2.7 | 31.8 | 109.3 | 3308 | 870 |
| de | 2.5 | 34.3 | 107.5 | 3909 | 870 |
| es | 2.4 | 25.1 | 86.2 | 3296 | 870 |
| fr | 3.2 | 63.6 | 102.4 | 3880 | 870 |
| hi | 2.3 | 44.9 | 112.1 | 3438 | 870 |
| ja | 2.4 | 22.9 | 76.6 | 3490 | 870 |
| ko | 2.2 | 19.1 | 67.1 | 3639 | 870 |
| pl | 3.1 | 28.9 | 97.6 | 2803 | 870 |
| ru | 2.4 | 25.6 | 90.4 | 4247 | 870 |
| zh | 2.3 | 17.3 | 59.6 | 3910 | 870 |

A whole app translated from nothing, at an assumed 40 characters per message. Later runs translate only new and changed text.

| Messages | Wall time, 1 language | Wall time, 10 languages | CPU hours, 10 languages |
| --- | --- | --- | --- |
| 300 | 6 min | 63 min | 3.03 |
| 3,000 | 63 min | 10.4 h | 30.29 |
| 30,000 | 10.4 h | 104.5 h | 302.93 |

### Checks passed by suite

A suite without checks shows how many of its texts were saved.

| Suite | ar | de | es | fr | hi | ja | ko | pl | ru | zh |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| legal | 85% (11/13) | 89% (16/18) | 89% (16/18) | 78% (14/18) | 100% (13/13) | 80% (12/15) | 87% (13/15) | 89% (16/18) | 88% (15/17) | 93% (14/15) |
| business | 100% (17/17) | 90% (18/20) | 80% (16/20) | 90% (18/20) | 89% (16/18) | 74% (14/19) | 68% (13/19) | 90% (18/20) | 95% (19/20) | 95% (18/19) |
| plurals | 100% (4/4) | 100% (4/4) | 100% (1/1) | 100% (1/1) | 100% (4/4) | 100% (4/4) | 100% (4/4) | 100% (4/4) | 100% (4/4) | 100% (4/4) |
| markup | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved | 2 of 6 saved |
| labels | 17% (1/6) | 33% (3/9) | 22% (2/9) | 44% (4/9) | 33% (2/6) | 11% (1/9) | 22% (2/9) | 22% (2/9) | 33% (3/9) | 22% (2/9) |
| terms | 27% (3/11) | 64% (7/11) | 64% (7/11) | 82% (9/11) | 36% (4/11) | 55% (6/11) | 27% (3/11) | 73% (8/11) | 82% (9/11) | 36% (4/11) |
| tone | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) |
| embedded | 80% (8/10) | 80% (8/10) | 70% (7/10) | 80% (8/10) | 90% (9/10) | 70% (7/10) | 50% (5/10) | 80% (8/10) | 90% (9/10) | 80% (8/10) |

### Form of "you"

Texts that address the reader formally or informally. An app should use one form.

| Language | Formal | Informal | Both in one text |
| --- | --- | --- | --- |
| de | 26 | 1 | 0 |
| fr | 16 | 0 | 1 |
| ru | 14 | 2 | 0 |

## opus-mt

Model: `Xenova/opus-mt-en-*`.

"Translated": texts the model took; the rest go to the next model in the list or wait for a person. "Accepted": saved without review. "Accepted but wrong": accepted by the checker, yet a check below failed, so it would ship.

| Language | Translated | Accepted | Checks passed | Accepted but wrong | chrF general | chrF legal |
| --- | --- | --- | --- | --- | --- | --- |
| ar | 91% (61/67) | 70% (47/67) | 47% (29/62) | 19 of 47 | 52.6 |  |
| de | 91% (61/67) | 78% (52/67) | 89% (65/73) | 4 of 52 | 63.5 | 70.8 |
| es | 84% (56/67) | 69% (46/67) | 80% (56/70) | 10 of 46 | 54.4 | 74.0 |
| fr | 84% (56/67) | 66% (44/67) | 87% (61/70) | 4 of 44 | 66.9 | 72.9 |
| hi | 93% (62/67) | 70% (47/67) | 40% (25/63) | 25 of 47 | 34.4 |  |
| ja | 93% (62/67) | 63% (42/67) | 3% (2/69) | 35 of 42 | 5.9 |  |
| ko | Opus-MT has no model from en to ko, or it could not be downloaded | | | | | |
| pl | Opus-MT has no model from en to pl, or it could not be downloaded | | | | | |
| ru | 93% (62/67) | 75% (50/67) | 63% (45/72) | 18 of 50 | 52.3 |  |
| zh | 93% (62/67) | 73% (49/67) | 55% (38/69) | 18 of 49 | 27.5 |  |

### Cost

Rates come from the reference sentences, after the model is loaded. Load time is paid once per run and language. Wall time depends on what else the machine is doing; CPU time is the steadier number. A language whose wall time is far above the others with a similar CPU time was slowed by other work.

| Language | Load, s | Wall s per 1,000 characters | CPU s per 1,000 characters | Peak memory, MB | Model on disk, MB |
| --- | --- | --- | --- | --- | --- |
| ar | 32.8 | 2.0 | 8.9 | 769 | 112 |
| de | 12.0 | 1.9 | 8.2 | 742 | 106 |
| es | 17.9 | 2.1 | 9.1 | 814 | 114 |
| fr | 20.6 | 2.4 | 10.4 | 848 | 108 |
| hi | 15.4 | 2.1 | 8.9 | 758 | 111 |
| ja | 32.5 | 3.1 | 13.2 | 671 | 94 |
| ru | 11.2 | 2.4 | 10.5 | 783 | 112 |
| zh | 17.6 | 1.8 | 7.8 | 863 | 114 |

A whole app translated from nothing, at an assumed 40 characters per message. Later runs translate only new and changed text.

| Messages | Wall time, 1 language | Wall time, 8 languages | CPU hours, 8 languages |
| --- | --- | --- | --- |
| 300 | 27 s | 4 min | 0.26 |
| 3,000 | 4 min | 36 min | 2.56 |
| 30,000 | 44 min | 5.9 h | 25.63 |

### Checks passed by suite

A suite without checks shows how many of its texts were saved.

| Suite | ar | de | es | fr | hi | ja | ru | zh |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| legal | 62% (8/13) | 100% (18/18) | 83% (15/18) | 94% (17/18) | 46% (6/13) | 0% (0/15) | 88% (15/17) | 80% (12/15) |
| business | 59% (10/17) | 95% (19/20) | 90% (18/20) | 95% (19/20) | 44% (8/18) | 11% (2/19) | 75% (15/20) | 47% (9/19) |
| plurals | 100% (4/4) | 100% (4/4) | 100% (1/1) | 100% (1/1) | 100% (4/4) | 0% (0/4) | 100% (4/4) | 100% (4/4) |
| markup | 1 of 6 saved | 2 of 6 saved | 2 of 6 saved | 1 of 6 saved | 0 of 6 saved | 0 of 6 saved | 2 of 6 saved | 1 of 6 saved |
| labels | 0% (0/6) | 56% (5/9) | 56% (5/9) | 44% (4/9) | 67% (4/6) | 0% (0/9) | 56% (5/9) | 44% (4/9) |
| terms | 18% (2/11) | 82% (9/11) | 82% (9/11) | 100% (11/11) | 0% (0/11) | 0% (0/11) | 9% (1/11) | 27% (3/11) |
| tone | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) | 0% (0/1) | 100% (1/1) | 100% (1/1) |
| embedded | 40% (4/10) | 90% (9/10) | 70% (7/10) | 80% (8/10) | 20% (2/10) | 0% (0/10) | 40% (4/10) | 50% (5/10) |

### Form of "you"

Texts that address the reader formally or informally. An app should use one form.

| Language | Formal | Informal | Both in one text |
| --- | --- | --- | --- |
| de | 25 | 2 | 0 |
| fr | 17 | 0 | 0 |
| ru | 14 | 2 | 1 |

## Accepted but wrong

Every translation the checker accepted although a check failed. These would ship without review.

| Engine | Language | Case | Failed check | Translation |
| --- | --- | --- | --- | --- |
| nllb | ar | legal/governing-law | term Berlin; term Germany | تُخضع هذه الاتفاقية لقوانين الجمهورية الاتحادية الألمانية. |
| nllb | ar | terms/linear | keep Notion; keep Slack; keep Linear | فكرة، التكاملات السلبية والخطية متاحة في خطة الأعمال. |
| nllb | ar | terms/stripe | keep Stripe | سترايب تقوم بمعالجة جميع المدفوعات بأمان |
| nllb | ar | terms/command | keep npm install | تشغيل تنصيب npm لتحديث CLI. |
| nllb | ar | terms/shortcut | term shortcut | اضغط على كترل+ ك لفتح قائمة الأوامر. |
| nllb | ar | terms/plan-name | keep Pro | قم بتحديثك إلى "بروف" للحصول على مشاريع غير محدودة |
| nllb | ar | terms/domain | keep docs.acme.dev | قم بزيارة doc.acme.dev للحصول على تعليمات الإعداد. |
| nllb | ar | embedded/file-and-email | keep report_2026.pdf | أرسل ملف تقرير_2026.pdf إلى finance@acme.example. |
| nllb | ar | embedded/mixed-quote | keep wireless headphones | نتائج البحث عن " سماعات الرأس اللاسلكية " في الإلكترونيات |
| nllb | de | legal/withdraw-consent | term lawfulness | Sie können Ihre Einwilligung jederzeit widerrufen. |
| nllb | de | legal/right-of-withdrawal | term withdrawal | Sie haben das Recht, diesen Vertrag innerhalb von 14 Tagen ohne Angabe eines Grunds zu kündigen. |
| nllb | de | business/us-date | avoid US date order | Aufforderung A-48213 wurde am 03/04/2026 versandt. |
| nllb | de | business/free-shipping | term dollars | Kostenloser Versand bei Bestellungen über 50. |
| nllb | de | terms/linear | keep Notion; keep Linear | Vorstellung, Slack- und Lineare-Integrationen sind im Geschäftsplan verfügbar. |
| nllb | de | terms/command | keep npm install | Führen Sie die Installation von npm aus, um die CLI zu aktualisieren. |
| nllb | de | terms/domain | keep docs.acme.dev | Besuchen Sie doc.acme.dev für Anleitungen zum Setup. |
| nllb | de | embedded/file-and-email | keep report_2026.pdf | Senden Sie die Datei-Bericht_2026.pdf an finance@acme.example. |
| nllb | de | embedded/mixed-quote | keep wireless headphones | Suchergebnisse für "drahtlose Kopfhörer" in Elektronik. |
| nllb | es | legal/withdraw-consent | term consent | El retiro no afecta a la legalidad del tratamiento realizado antes de la retirada. |
| nllb | es | legal/right-of-withdrawal | term withdrawal | Tiene derecho a retirarse de este contrato en un plazo de catorce días sin dar ninguna razón. |
| nllb | es | business/payment-terms | digits (lost 1.5) | Los términos de pago: 30 días netos. |
| nllb | es | business/us-date | avoid US date order | La orden A-48213 fue enviada el 03/04/2026. |
| nllb | es | business/contact | keep billing@acme.example; digits (lost 49301234567) | ¿Cuáles son las preguntas sobre su factura? |
| nllb | es | terms/linear | keep Notion; keep Linear | Noción, Slack e integraciones lineales están disponibles en el plan de negocios. |
| nllb | es | terms/command | keep npm install | Ejecutar la instalación npm para actualizar el CLI. |
| nllb | es | terms/domain | keep docs.acme.dev | Visite doc.acme.dev para obtener instrucciones de configuración. |
| nllb | es | embedded/file-and-email | keep finance@acme.example | Envía el archivo report_2026.pdf a finan@acme.example. |
| nllb | es | embedded/one-time-code | digits (lost 10) | Su código es 482913. |
| nllb | es | embedded/mixed-quote | keep wireless headphones | Resultados de búsqueda de "auriculares inalámbricos" en Electrónica. |
| nllb | fr | legal/withdraw-consent | term consent | Le retrait ne modifie pas la légalité du traitement effectué avant le retrait. |
| nllb | fr | legal/governing-law | term Berlin | Le présent accord est régi par les lois de la République fédérale d'Allemagne. |
| nllb | fr | legal/complaint | term supervisory authority | Vous avez le droit de déposer une plainte auprès d'une autorité de surveillance. |
| nllb | fr | legal/right-of-withdrawal | term withdrawal | Vous avez le droit de vous retirer de ce contrat dans les quatorze jours sans donner de raison. |
| nllb | fr | business/us-date | avoid US date order | L'ordre A-48213 a été expédié le 03/04/2026. |
| nllb | fr | business/contact | keep billing@acme.example | Questions concernant votre facture: envoyez un courriel à la facturation@acme.example ou appelez le +49 30 1234567. |
| nllb | fr | terms/linear | keep Notion | Les intégrations Slack et Linear sont disponibles dans le plan d'affaires. |
| nllb | fr | terms/command | keep npm install | Exécutez l'installation npm pour mettre à jour les CLI. |
| nllb | fr | embedded/file-and-email | keep report_2026.pdf | Envoyer le dossier rapport_2026.pdf à l'adresse finance@acme.example. |
| nllb | fr | embedded/mixed-quote | keep wireless headphones | Résultats de recherche pour "écouteurs sans fil" dans Electronics. |
| nllb | hi | business/us-date | avoid US date order | आदेश A-48213 03/04/2026 को भेजा गया। |
| nllb | hi | business/contact | keep billing@acme.example | बिलिंग@acme.example पर ईमेल करें या +49 30 1234567 पर कॉल करें। |
| nllb | hi | terms/linear | keep Notion; keep Slack; keep Linear | व्यवसाय योजना में स्लैक और रैखिक एकीकरण उपलब्ध हैं। |
| nllb | hi | terms/stripe | keep Stripe | स्ट्राइप सभी भुगतानों को सुरक्षित रूप से संसाधित करता है। |
| nllb | hi | terms/command | keep npm install | सीआईएल को अद्यतन करने के लिए एनपीएम स्थापना चलाएं. |
| nllb | hi | terms/plan-name | keep Pro | असीमित परियोजनाओं के लिए प्रो में अपग्रेड करें। |
| nllb | hi | terms/domain | keep docs.acme.dev | स्थापना निर्देश के लिए doc.acme.dev पर जाएं। |
| nllb | hi | embedded/file-and-email | keep report_2026.pdf | फ़ाइल रिपोर्ट_2026.pdf को finance@acme.example पर भेजें। |
| nllb | ja | legal/accept-terms | term terms | アカウントを作成することで,お客様は当社のサービス条件に同意し,当社のプライバシーポリシーを承認します. |
| nllb | ja | legal/withdraw-consent | term consent | 撤回は,撤回前に実施された処理の合法性に影響を与えません. |
| nllb | ja | legal/liability-cap | term liability | 法律により許容される最大限度では,当社の総負責は,請求前の12ヶ月で支払った金額を超えない. |
| nllb | ja | business/address | keep Acme Logistics GmbH; keep Friedrichstraße 123 | 返品をドイツのアクミー・ロジスティック GmbH,フリードリヒストラース 123,10117ベルリンに送る. |
| nllb | ja | business/vat-included | term VAT | すべての価格には19%の税税が含まれています. |
| nllb | ja | business/contact | keep billing@acme.example | 請求書に関する質問は? 請求@acme.exampleにメールするか, +49 30 1234567に電話してください. |
| nllb | ja | business/refund-window | term business days | 返済は5~7日間のうちに処理されます. |
| nllb | ja | terms/linear | keep Notion; keep Slack; keep Linear | 概念,スラックおよび線形統合はビジネスプランで利用可能である. |
| nllb | ja | terms/command | keep npm install | CLIを更新するために npm インストールを実行します. |
| nllb | ja | terms/plan-name | keep Pro | プロジェクトを無制限にアップグレードする |
| nllb | ja | embedded/file-and-email | keep report_2026.pdf | ファイルレポート_2026.pdfを finance@acme.exampleに送信する. |
| nllb | ja | embedded/api-key | keep sk_live_ | スク_ライブ_ で始まる API キーを使います. |
| nllb | ja | embedded/mixed-quote | keep wireless headphones | 電子で"無線ヘッドホン"の検索結果 |
| nllb | ko | legal/company-register | keep Acme GmbH; keep HRB 123456 B | Acme GmbH는 베를린-차를텐부르크 지방법원에서 HRB 123456 B로 등록되어 있습니다. |
| nllb | ko | business/iban | keep DE89 3704 0044 0532 0130 00 | IBAN DE89 3704 0044 0532 0130 00로 금액을 송신하고 청구서 번호를 참고로 사용하시기 바랍니다. |
| nllb | ko | business/address | keep Acme Logistics GmbH; keep Friedrichstraße 123 | 환불을 독일의 프리드리히 스트레이스 123, 10117 베를린에 보내십시오. |
| nllb | ko | business/vat-included | term VAT | 모든 가격에는 19%의 mom가 포함되어 있습니다. |
| nllb | ko | business/contact | keep billing@acme.example | 청구서에 대한 질문? 빌링@acme.example에 이메일을 보내거나 +49 30 1234567에 전화하십시오. |
| nllb | ko | business/refund-window | term business days | 환불은 5~7일 이내에 처리됩니다. |
| nllb | ko | terms/wallets | keep Apple Pay; keep Google Pay | 애플 페이 또는 구글 페이로 지불하세요. |
| nllb | ko | terms/linear | keep Notion; keep Linear | 개념, Slack 및 선형 통합은 비즈니스 계획에서 사용할 수 있습니다. |
| nllb | ko | terms/stripe | keep Stripe | 스트라이프는 모든 결제를 안전하게 처리합니다. |
| nllb | ko | terms/command | keep npm install | CLI를 업데이트하기 위해 npm 설치를 실행하십시오. |
| nllb | ko | terms/plan-name | keep Pro | 프로로 업그레이드해서 무한한 프로젝트를 받을 수 있습니다. |
| nllb | ko | terms/domain | keep docs.acme.dev | 설치 지침을 위해 docs.acme.dev에 방문하십시오. |
| nllb | ko | embedded/version | keep 2.4.1 | 버전 2.4.1은 이제 iOS 및 Android에 사용할 수 있습니다. |
| nllb | ko | embedded/file-and-email | keep report_2026.pdf; keep finance@acme.example | 파일 보고서_2026.pdf를 finance@acme.example에 보내십시오. |
| nllb | ko | embedded/one-time-code | keep 482913 | 코드 482913입니다 10분 후에 만료됩니다 |
| nllb | ko | embedded/mixed-quote | keep wireless headphones | 전자에서 "무선 헤드폰"을 검색한 결과 |
| nllb | pl | legal/governing-law | term Berlin | Niniejsze porozumienie podlega prawom Republiki Federalnej Niemiec. |
| nllb | pl | legal/complaint | term supervisory authority | Masz prawo złożyć skargę do organu nadzorczego. |
| nllb | pl | business/payment-terms | digits (lost 1.5) | Okres płatności: 30 dni netto. |
| nllb | pl | business/us-date | avoid US date order | Zamówienie A-48213 wysłane w dniu 03/04/2026. |
| nllb | pl | terms/linear | keep Notion | Pojęcie, integracje Slack i Linear są dostępne w planie biznesowym. |
| nllb | pl | terms/command | keep npm install | Uruchomić instalację npm do aktualizacji CLI. |
| nllb | pl | terms/domain | keep docs.acme.dev | Wytyczne dotyczące konfiguracji należy odwiedzić na stronie doc.acme.dev. |
| nllb | pl | embedded/file-and-email | keep report_2026.pdf | Wysyłać raport_2026.pdf na adres finance@acme.example. |
| nllb | pl | embedded/mixed-quote | keep wireless headphones | Wyniki wyszukiwania "prze słuchawki bezprzewodowe" w Elektronikach. |
| nllb | ru | legal/withdraw-consent | term lawfulness | Вы можете отозвать свое согласие в любое время. |
| nllb | ru | legal/governing-law | term Berlin | Настоящее Соглашение регулируется законодательством Федеративной Республики Германия. |
| nllb | ru | business/us-date | keep A-48213 | Заказ А-48213 отправлен 3/04/2026. |
| nllb | ru | terms/linear | keep Notion | Понятие, Slack и Linear интегрированы в бизнес-плане. |
| nllb | ru | terms/command | keep npm install | Запустить npm установку для обновления CLI. |
| nllb | ru | embedded/mixed-quote | keep wireless headphones | Результаты поиска "бедровые наушники" в электронной почте. |
| nllb | zh | legal/company-register | keep Acme GmbH | 据报道,该公司的公司已在柏林-查洛顿堡地方法院注册,以HRB 123456 B为名. |
| nllb | zh | business/contact | keep billing@acme.example | 您的账单的问题? 电子邮件发送到账单@acme.example或拨打+49 30 1234567. |
| nllb | zh | terms/wallets | keep Apple Pay; keep Google Pay | 使用果支付或谷歌支付. |
| nllb | zh | terms/linear | keep Notion; keep Linear | 概念,Slack和线性集成可在商业计划中使用. |
| nllb | zh | terms/stripe | keep Stripe | 斯泰尔普将所有支付都进行安全处理. |
| nllb | zh | terms/command | keep npm install | 运行 npm 安装更新CLI. |
| nllb | zh | terms/plan-name | keep Pro | 升级到专业,以获得无限项目. |
| nllb | zh | embedded/file-and-email | keep report_2026.pdf | 发送文件报告_2026.pdf到 finance@acme.example. |
| nllb | zh | embedded/mixed-quote | keep wireless headphones | 在电子中搜索"无线耳机"的结果. |
| opus-mt | ar | legal/accept-terms | term privacy | بإنشاء حساب، توافق على شروط الخدمة وتعترف بسياستنا الخاصة |
| opus-mt | ar | legal/withdraw-consent | term consent | ولا يؤثر الانسحاب على شرعية المعالجة التي تتم قبل الانسحاب. |
| opus-mt | ar | legal/termination | term terminate | يجوز لأي من الطرفين أن ينهي هذا الاتفاق بإشعار كتابي مدته 30 يوما. |
| opus-mt | ar | legal/company-register | keep Acme GmbH; keep HRB 123456 B | أكمي غمب هي مسجلة لدى المحكمة المحلية في برلين - تشارلوتنبرغ تحت HRB 123456B. |
| opus-mt | ar | business/iban | keep DE89 3704 0044 0532 0130 00; digits (lost 89370400440532013000) | يرجى نقل المبلغ إلى IBAN DE89 37004 0044 5032 030 00 واستخدام رقم الفاتورة كمرجع. |
| opus-mt | ar | business/vat-id | keep DE123456789 | رقم تعريفنا على VAT هو DI123456789. |
| opus-mt | ar | business/address | keep Acme Logistics GmbH; keep Friedrichstraße 123 | "أرسلوا إلى "أكمي لوجيستيز جيمب هيه "فريدمستراي 123, 10117 برلين, ألمانيا |
| opus-mt | ar | business/vat-included | term VAT | جميع الأسعار تتضمن 19% من القيمة المضافة |
| opus-mt | ar | business/contact | keep billing@acme.example | اسئلة عن مشروع القانون الخاص بك؟ البريد الإلكتروني: biting@acme.example أو الاتصال +49 30 1234567. |
| opus-mt | ar | terms/wallets | keep Apple Pay; keep Google Pay | الدفع مع شركة " آبل باي " أو " جوجل " |
| opus-mt | ar | terms/linear | keep Notion; keep Slack; keep Linear | ويمكن الاطلاع على دمجات في الخطة التجارية. |
| opus-mt | ar | terms/stripe | keep Stripe | (هـ) تجهيز جميع المدفوعات بأمان. |
| opus-mt | ar | terms/command | keep npm install | تنفيذ npm تثبيت إلى تحديث مُلَفّر. |
| opus-mt | ar | terms/plan-name | keep Pro | ترقية إلى برو للحصول على مشاريع غير محدودة. |
| opus-mt | ar | terms/domain | keep docs.acme.dev | زيارة للدكتارات. أكمي. دييف لأوامر التثبيت. |
| opus-mt | ar | embedded/version | digits (lost 2.4, 1); keep 2.4.1 | ويمكن الآن الحصول على أيوس وأندرويد. |
| opus-mt | ar | embedded/file-and-email | keep report_2026.pdf; keep finance@acme.example | أرسل تقرير الملف إلى confinance@acme.example. |
| opus-mt | ar | embedded/api-key | keep sk_live_ | إستعمل API مفتاح مع. |
| opus-mt | ar | embedded/mixed-quote | keep wireless headphones | نتائج البحث عن "الهواتف بلا أسلاك" في الإلكترونيات. |
| opus-mt | de | business/us-date | avoid US date order | Bestellung A-48213 am 03/04/2026 versendet. |
| opus-mt | de | terms/linear | keep Notion | Die Begriffe Slack, Slack und Linear sind im Businessplan verfügbar. |
| opus-mt | de | terms/command | keep npm install | Führen Sie npm installieren, um die CLI zu aktualisieren. |
| opus-mt | de | embedded/mixed-quote | keep wireless headphones | Suchergebnisse für "wireless headsets" in Electronics. |
| opus-mt | es | legal/complaint | term supervisory authority | Tiene derecho a presentar una reclamación ante una autoridad de supervisión. |
| opus-mt | es | legal/right-of-withdrawal | term withdrawal | Tiene derecho a retirarse de este contrato dentro de los catorce días sin dar ninguna razón. |
| opus-mt | es | legal/company-register | keep HRB 123456 B | Acme GmbH está registrada en el Tribunal Local de Berlín-Charlottenburg bajo HRB 12356 B. |
| opus-mt | es | business/us-date | avoid US date order | El pedido A-48213 se envió el 03/04/2026. |
| opus-mt | es | business/contact | keep billing@acme.example | ¿Preguntas sobre su factura? Envíe un correo electrónico a billing@acme.ejemplo o llame al +49 30 1234567. |
| opus-mt | es | terms/linear | keep Linear | Notion, Slack y las integraciones lineales están disponibles en el plan de negocio. |
| opus-mt | es | terms/command | keep npm install | Ejecute la instalación npm para actualizar el CLI. |
| opus-mt | es | embedded/file-and-email | keep finance@acme.example | Enviar el archivo report_2026.pdf a finance@acme.ejemplo. |
| opus-mt | es | embedded/one-time-code | digits (lost 10) | Su código es 482913. |
| opus-mt | es | embedded/mixed-quote | keep wireless headphones | Resultados de búsqueda para "Auriculares inalámbricos" en Electrónica. |
| opus-mt | fr | legal/right-of-withdrawal | term withdrawal | Vous avez le droit de vous retirer de ce contrat dans les quatorze jours sans donner de raison. |
| opus-mt | fr | business/contact | keep billing@acme.example | Des questions sur votre facture? Envoyez un courriel à facturation@acme.example ou appelez le +49 30 1234567. |
| opus-mt | fr | embedded/file-and-email | keep report_2026.pdf | Envoyez le rapport de fichier_2026.pdf à finance@acme.example. |
| opus-mt | fr | embedded/mixed-quote | keep wireless headphones | Résultats de recherche pour "écouteurs sans fil" en Electronique. |
| opus-mt | hi | legal/accept-terms | term terms | एक खाते में आकर आप सेवा के हमारे पद पर सहमत हैं और हमारी गोपनीयता नीति स्वीकार करते हैं । |
| opus-mt | hi | legal/termination | term terminate | या तो पार्टी 30 दिन के लिखित सूचना के साथ इस मसौदा को बन्द कर सकती है. |
| opus-mt | hi | legal/liability-cap | term liability | कानून के आधार पर दी गयी अधिकतम सीमा तक, हमारा पूरा दोष उस रकम से बढ़कर नहीं जो आपने पिछले बारह महीनों में दिया था । |
| opus-mt | hi | legal/governing-law | term Germany | बर्लिन के न्यायालयों में ख़ास अधिकार है । |
| opus-mt | hi | legal/payment-obligation | term invoice | मनपसंद ग्राहक 14 दिन की रसीद के भीतर सब को रोटी दे। |
| opus-mt | hi | legal/company-register | keep Acme GmbH; keep HRB 123456 B | आम तौर पर, बर्लिन-CAConviviviengनबर्ग के स्थानीय आँगन के साथ रजिस्टर किया जाता है HRB356 बी. |
| opus-mt | hi | business/iban | keep DE89 3704 0044 0532 0130 00; digits (lost 89370400440532013000) | कृपया मुझे 8744450 00 00 00 00 00 00 पर की मात्रा को हस्तांतरित करें और संदर्भ के रूप में scrat संख्या का उपयोग करें. |
| opus-mt | hi | business/vat-id | keep DE123456789 | हमारी वीएएएए पहचान संख्या D12356789 है. |
| opus-mt | hi | business/address | keep Acme Logistics GmbH; keep Friedrichstraße 123 | ADYYLLL TAN लॉग्स जीम्बी, फिकम्पिक 123, 10117 बर्लिन, जर्मनी में वापस भेजें. |
| opus-mt | hi | business/payment-terms | digits (lost 1.5) | भुगतान शर्तों: $ 30 दिन. प्रति माह का अंतिम भुगतान भारी तराजू पर लागू होता है. |
| opus-mt | hi | business/us-date | keep A-48213 | आदेश ए-48213 2लैंड २,२०/२०26 पर. |
| opus-mt | hi | business/contact | keep billing@acme.example; digits (lost 49301234567) | अपने बिल के बारे में प्रश्‍न? |
| opus-mt | hi | terms/wallets | keep Apple Pay; keep Google Pay | सेप्पल पैसे या गूगल भुगतान से भरें. |
| opus-mt | hi | terms/linear | keep Notion; keep Slack; keep Linear | नैटली, ब्लू और लीनियर संयोजन व्यापार योजना पर उपलब्ध हैं. |
| opus-mt | hi | terms/stripe | keep Stripe | सभी तरह से भुगतान की प्रक्रिया. |
| opus-mt | hi | terms/github | keep GitHub | Git खाता को भण्डार से कनेक्ट करें. |
| opus-mt | hi | terms/command | keep npm install | क्लिक I अद्यतन करने के लिए nm संस्थापित करें. |
| opus-mt | hi | terms/shortcut | term shortcut | कमांड मेन्यू खोलने के लिए कंट्रोल+K दबाएँ. |
| opus-mt | hi | terms/plan-name | keep Pro | असीमित परियोजना प्राप्त करने के लिए अद्यतन. |
| opus-mt | hi | terms/domain | keep docs.acme.dev | निर्देश सेट के लिए +2 देखें. |
| opus-mt | hi | embedded/version | digits (lost 2.4); keep 2.4.1 | संस्करण 2. 4. 1 अब आईएस तथा एंडोडी के लिए उपलब्ध है. |
| opus-mt | hi | embedded/file-and-email | keep report_2026.pdf; keep finance@acme.example | फ़ाइल रिपोर्ट भेजें (_2026. gconfd के लिए  खर्च करने के लिए; उदाहरण. |
| opus-mt | hi | embedded/one-time-code | keep 482913; digits (lost 482913) | आपका कोड 4813 है. यह 10 मिनट में खत्म हो गया है. |
| opus-mt | hi | embedded/api-key | keep sk_live_ | एपीआई कुंजी का प्रयोग करें जो कि  पहिले से मौजूद है _sk_ |
| opus-mt | hi | embedded/mixed-quote | keep wireless headphones | इलेक्ट्रॉनिक सहायताओं में "स्टिफ़ोटल फोन" के लिए खोज परिणाम. |
| opus-mt | ja | legal/accept-terms | term terms; term privacy | あなた がた は うわべ の 者, すなわち, わたし たち の 宗族 の 告 を す べ き 手紙 で, クレスケ な 心 で わたし たち の 告白 する こと を 認め て い る. |
| opus-mt | ja | legal/withdraw-consent | term consent | あなた は 時 に も 遠ざか り, 道 に 陥 ら な い よう に し, その 後 に け て, け流 す こと の な い よう に し て は な ら な い. |
| opus-mt | ja | legal/legal-basis | digits (lost 6, 1); term GDPR | わたしたちは,あなたの航海の下に,シャフクシの行を,かつ準備をした. 今まで,あなたがたの部分はめい育てられた. |
| opus-mt | ja | legal/termination | digits (lost 30); term terminate | もし その 場合 に, この 航海 が 危険 の 日 に 書 か れ て い る の だ から, 盗賊 の 意 を 知 っ て い る 場合 が あ ろ う. |
| opus-mt | ja | legal/liability-cap | term liability | それ から ビグリオ (彼 ら は, わたし たち の 律法 に よ っ て 伝え られ た, 十二 か月 の 間, あなた がた に 支払 わ な い で あ ろ う.) |
| opus-mt | ja | legal/governing-law | term Berlin; term Germany | この 宣告 は 決定 を 受け た もの の おきて に よ っ て 世 を 治め, ギロデ の 及 ぶ もの を 分裂 は て る. アビび と の 庭 は 遠 く 及 び, 暴言 は 遠 く な る. |
| opus-mt | ja | legal/complaint | term supervisory authority | あなた は 正し い 懲 しめ を も っ て, 堅 い 騒ぎ を 忍 ん だ. |
| opus-mt | ja | legal/payment-obligation | digits (lost 14); term invoice | 収穫 の あ る とおり, クミラ は 満二 日 の 間 の あいだ 買いもど す こと が でき る. |
| opus-mt | ja | legal/company-register | keep Acme GmbH; keep HRB 123456 B | サムガム は 寄 れ て, クムミクム に 至 る まで の こと が  あ っ た. すなわち ササクメシ び と の 腰 に は 寄 り, クン ・ タク の 下 に あ る. |
| opus-mt | ja | business/iban | keep DE89 3704 0044 0532 0130 00; digits (lost 89370400440532013000) | 祈 っ て い る こと を お 願 い し なさ い. すなわち, スア, オク, ロデ, マッカデ, タ, プデ, マッカデ, 魔術, 魔術 など に つ い て 祈 り なさ い. |
| opus-mt | ja | business/vat-id | keep DE123456789 | われ ら の 君 は スキム, クミン, シャン, キシ マデラ で あ る. |
| opus-mt | ja | business/address | keep Acme Logistics GmbH; keep Friedrichstraße 123; keep 10117 | ホリム に 曲 り, ガサム, タハム, ベテリ, ロデ, カルム, フデム, カナフル ・ カシャン に 帰 れ た. |
| opus-mt | ja | business/payment-terms | digits (lost 30, 1.5) | 錬達 は 限り な く, 網 は すみやか に 傾 き, 旅路 の 期ア は 遠 お し て, クミン を 打 つ こと を 好 み, はかり を も っ て 自制 力 を ふる い なさ い. |
| opus-mt | ja | business/us-date | keep A-48213 | カクナ, コンパテ, カデ, カメリ, タハテ, カッタ, アン カメテ で あ る. |
| opus-mt | ja | business/free-shipping | digits (lost 50); term dollars | ここで人々にり上げてミクロを並べ, |
| opus-mt | ja | business/vat-included | digits (lost 19); term VAT | すべて の 価 は, 尊 い 宝 で あ っ て, 心 に 借り が あ る. |
| opus-mt | ja | business/contact | keep billing@acme.example; digits (lost 49301234567) | あなた がた の あいさつ は, いまだ  こと で あ る か. (その 手紙 は, クタ, タビル, クリ, タハン, タ), カナ, タビン, タビン, カルセン) ". |
| opus-mt | ja | business/refund-window | digits (lost 5, 7); term business days | 忍耐 は 錬達 の うち に とどま り, 旅路 に 重 く な る. |
| opus-mt | ja | business/quantity-discount | digits (lost 3, 15) | 盗み と 料理 人 は, もはや  』. |
| opus-mt | ja | plurals/gender-reply | term comment | {gender, select, female {これ は, あなた がた が 従順 で あ る こと を, 証明 し て い る ため で あ る.} male {神 は, あなた がた が 義 と さ れ る こと を, キリスト に よ っ て 証明 し て い る ため で あ る.} other {そして, 彼 ら に よ っ て, あなた がた の 従順 な 結果 を, あがな っ て くれ た の で あ る.}} |
| opus-mt | ja | terms/wallets | keep Apple Pay; keep Google Pay | プレアデス や 水晶 を も っ て 行 く こと が でき る. |
| opus-mt | ja | terms/linear | keep Notion; keep Slack; keep Linear | クミン を 用い, クタ な い 所 に  before クミン を 張 ら な い. |
| opus-mt | ja | terms/stripe | keep Stripe | マッテ ・ スクスキコ は すべて の 実 を 取り入れ る. |
| opus-mt | ja | terms/github | keep GitHub | あなた の 暴虐 な はかりごと を, だて に つ い て の 交わり を し て は な ら な い. |
| opus-mt | ja | terms/command | keep npm install | 薄 い ん で, や に  against二 つ を ま き, クミン に 使 う. |
| opus-mt | ja | terms/shortcut | term shortcut | プテ を 開 い て 人々 に 命 じ, 公平 を 開 く こと を. |
| opus-mt | ja | terms/plan-name | keep Pro | マグリオテパト に は ベノン を 打 つ こと を し な い で あ ろ う. |
| opus-mt | ja | terms/domain | keep docs.acme.dev | モナ は 欺 き, 憤 り は 偽り を な し, 高命 の 時 は 命令 を うけ る. |
| opus-mt | ja | tone/password-rule | digits (lost 12) | あなた の 二 くびき の 二 分 の 一 は い な けれ ば な ら な い. |
| opus-mt | ja | embedded/version | digits (lost 2.4, 1); keep 2.4.1 | カルネ, さや ベネム, 去 れ, 憤 る こと は 情 深 い こと で あ る. |
| opus-mt | ja | embedded/file-and-email | keep report_2026.pdf; keep finance@acme.example | そして,  先 の 者 に 報 い, 帆柱 の あ る 所 を 送 っ て くださ い. 生マ, クミン まで も その まま に し て や り, |
| opus-mt | ja | embedded/one-time-code | keep 482913; digits (lost 482913, 10) | あなたの船はアマククム,クシャン,クシの隊ムで,あなたのさはかげられる. |
| opus-mt | ja | embedded/api-key | keep sk_live_ | また, 水 の おもて に, 冷た の かぎ を 放 つ かぎ を 投げ捨て る. |
| opus-mt | ja | embedded/temperature | digits (lost 21); term Dubai | (それをきたならば,ラマン・カラケリムにいた. |
| opus-mt | ja | embedded/mixed-quote | keep wireless headphones | そのかしらはエル・パランにおいて,その頭になんの飾りをしなければならない. |
| opus-mt | ru | legal/withdraw-consent | term lawfulness | Вы можете отозвать свое согласие в любое время. |
| opus-mt | ru | legal/legal-basis | term GDPR | Мы обрабатываем ваши личные данные согласно статье 6(1)(b) ВВП, чтобы выполнить наш контракт с вами. |
| opus-mt | ru | business/address | keep Friedrichstraße 123 | Отправьте обратно в Acme Logistics GmbH, Фридрихстрайте 123, 10117 Берлин, Германия. |
| opus-mt | ru | business/payment-terms | digits (lost 1.5) | Условия оплаты: чистые 30 дней. |
| opus-mt | ru | business/us-date | avoid US date order | Приказ A-48213 отправлен 03/04/2026. |
| opus-mt | ru | business/contact | keep billing@acme.example; digits (lost 49301234567) | Вопросы о вашем законопроекте? |
| opus-mt | ru | terms/wallets | keep Apple Pay | Плати с Apple или Google Pay. |
| opus-mt | ru | terms/linear | keep Notion; keep Slack; keep Linear | В бизнес-плане предусмотрены интеграционные варианты новации, слака и линейных связей. |
| opus-mt | ru | terms/stripe | keep Stripe | Взрывной процесс обработки всех платежей надежно. |
| opus-mt | ru | terms/github | keep GitHub | Соедините свой счет с импортными хранилищами. |
| opus-mt | ru | terms/command | keep npm install | Запустить установку Npm для обновления CLI. |
| opus-mt | ru | terms/shortcut | term shortcut | Нажмите на "2.2+K" для открытия меню команд. |
| opus-mt | ru | terms/plan-name | keep Pro | Модернизация в про, чтобы получить неограниченные проекты. |
| opus-mt | ru | terms/domain | keep docs.acme.dev | Посетите инструкции по подготовке документов. |
| opus-mt | ru | embedded/version | digits (lost 2.4, 1); keep 2.4.1 | Версия 2-0, сейчас доступна для iOS и Android. |
| opus-mt | ru | embedded/file-and-email | keep report_2026.pdf; keep finance@acme.example | Отправьте отчет по файлу_2026.pdf на Financial@acme.axple. |
| opus-mt | ru | embedded/api-key | keep sk_live_ | Используйте ключ API, который начинается со ck_live_. |
| opus-mt | ru | embedded/mixed-quote | keep wireless headphones | Результаты поиска "беспроводных наушников" в электронике. |
| opus-mt | zh | legal/accept-terms | term terms | 通过开立账户 你同意我们的服务条件 承认我们的隐私政策 |
| opus-mt | zh | legal/withdraw-consent | term consent | 退出不影响退出前处理的合法性。 |
| opus-mt | zh | legal/legal-basis | term GDPR | 我们根据《公约》第6条第1款(b)项处理你的个人资料,以便履行我们与你签订的合同。 |
| opus-mt | zh | business/iban | keep DE89 3704 0044 0532 0130 00; digits (lost 89370400440532013000) | 请将这笔金额转入IBAN DE89 3704 3704 0044 0532 0130 00,并使用发票号作为参考。 |
| opus-mt | zh | business/address | keep Acme Logistics GmbH; keep Friedrichstraße 123 | 向德国柏林弗里德里希斯特拉涅州艾克后勤集团 123,10117发回回 |
| opus-mt | zh | business/payment-terms | digits (lost 30, 1.5) | 逾期未交余额每月应收取1.15美元的逾期费。 |
| opus-mt | zh | business/vat-included | digits (lost 19) | 所有价格包括增值税。 |
| opus-mt | zh | business/contact | keep billing@acme.example; digits (lost 49301234567) | 有关你的账单的问题? |
| opus-mt | zh | business/quantity-discount | digits (lost 3, 15); avoid save as storing | 买三家或三家以上 并保存 。 |
| opus-mt | zh | terms/wallets | keep Apple Pay; keep Google Pay | 以苹果付费或谷歌付费支付。 |
| opus-mt | zh | terms/linear | keep Notion; keep Slack; keep Linear | 业务计划中载有关于点子、黑和线性整合的内容。 |
| opus-mt | zh | terms/stripe | keep Stripe | 平面处理所有付款,并安全处理。 |
| opus-mt | zh | terms/command | keep npm install | 运行 npm 安装以更新 CLI 。 |
| opus-mt | zh | terms/domain | keep docs.acme.dev | 访问医生 ACME. dev 以获取设置指令 |
| opus-mt | zh | embedded/file-and-email | keep report_2026.pdf; keep finance@acme.example | 发送文件报告_ 2026. pdf 至 Finance@acme.example 。 |
| opus-mt | zh | embedded/one-time-code | digits (lost 482913, 10) | 你的密码是482913 十分钟后失效 |
| opus-mt | zh | embedded/api-key | keep sk_live_ | 使用 sk_ live_ 开头的 API 键。 |
| opus-mt | zh | embedded/mixed-quote | keep wireless headphones | 电子系统“无线耳机”的搜索结果。 |
