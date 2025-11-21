export default {
  async fetch(request, env) {
    const TOKEN = "7743552799:AAHJ3K_MyK18IRFgtzkCf7SYjOkmJJ2Q7xs"; // Telegram Bot Token
    const TELEGRAM_API = `https://api.telegram.org/bot${TOKEN}`;

    const USERS = env.USERS;   // KV Namespace for users
    const ORDERS = env.ORDERS; // KV Namespace for orders

    const ADMIN_USERNAME = "admin"; // Admin Username
    const ADMIN_PASSWORD = "12345"; // Admin Password

    const BKASH_NUMBER = "01965064030"; // বিকাশ নাম্বার

    // In-memory session tracking
    let adminSessions = {}; 
    let adminStep = {}; 
    let userStep = {};

    if (request.method === "POST") {
      const update = await request.json();
      if (!update.message || !update.message.chat) return new Response("OK");

      const chatId = update.message.chat.id.toString();
      const text = update.message.text || "";
      let reply = "";

      // ================================
      // User Order Wizard
      // ================================
      if (userStep[chatId]) {
        const stepData = userStep[chatId];
        switch(stepData.step) {
          case "uid":
            stepData.uid = text;
            stepData.step = "package";
            reply = `📦 ডায়মন্ড প্যাকেজ লিস্ট:

1️⃣ 25💎 = 28 TK
2️⃣ 50💎 = 45 TK
3️⃣ 115💎 = 95 TK
4️⃣ 240💎 = 185 TK
5️⃣ 355💎 = 270 TK
6️⃣ 480💎 = 360 TK
7️⃣ 610💎 = 490 TK
8️⃣ 725💎 = 595 TK
9️⃣ 850💎 = 630 TK
🔟 1090💎 = 805 TK
11️⃣ 1240💎 = 900 TK
12️⃣ 1480💎 = 1120 TK
13️⃣ 1720💎 = 1270 TK
14️⃣ 1850💎 = 1350 TK
15️⃣ 2090💎 = 1500 TK
16️⃣ 2530💎 = 1690 TK
17️⃣ 3140💎 = 2400 TK
18️⃣ 3770💎 = 2700 TK
19️⃣ 5060💎 = 3670 TK
20️⃣ 10120💎 = 6900 TK

⭐ Weekly --> 165 TK
⭐ Monthly --> 800 TK
⭐ Level Up Pass --> 170 TK

Evo Access Package:
3 Day = 80 BDT
7 Day = 120 BDT
30 Day = 400 BDT
30 Day ×2 = 650 BDT

Weekly Lite Package:
×1 = 45 TK
×2 = 90 TK
×3 = 135 TK
×5 = 225 TK
×10 = 450 TK

আপনি কোন প্যাকেজ অর্ডার করতে চান? (সংখ্যা লিখুন)`;
            break;

          case "package":
            const packageMap = {
              "1": "25💎 = 28 TK",
              "2": "50💎 = 45 TK",
              "3": "115💎 = 95 TK",
              "4": "240💎 = 185 TK",
              "5": "355💎 = 270 TK",
              "6": "480💎 = 360 TK",
              "7": "610💎 = 490 TK",
              "8": "725💎 = 595 TK",
              "9": "850💎 = 630 TK",
              "10": "1090💎 = 805 TK",
              "11": "1240💎 = 900 TK",
              "12": "1480💎 = 1120 TK",
              "13": "1720💎 = 1270 TK",
              "14": "1850💎 = 1350 TK",
              "15": "2090💎 = 1500 TK",
              "16": "2530💎 = 1690 TK",
              "17": "3140💎 = 2400 TK",
              "18": "3770💎 = 2700 TK",
              "19": "5060💎 = 3670 TK",
              "20": "10120💎 = 6900 TK"
            };
            if (!packageMap[text]) {
              reply = "ভুল ইনপুট! দয়া করে তালিকা থেকে সংখ্যা নির্বাচন করুন।";
            } else {
              stepData.package = packageMap[text];
              stepData.step = "payment";
              reply = `পেমেন্ট পদ্ধতি নির্বাচন করুন:

1️⃣ বিকাশ (নম্বর: ${BKASH_NUMBER})
2️⃣ রকেট
3️⃣ ব্যাংক ট্রান্সফার`;
            }
            break;

          case "payment":
            const paymentMap = { "1": "বিকাশ", "2": "রকেট", "3": "ব্যাংক" };
            if (!paymentMap[text]) {
              reply = "ভুল ইনপুট! 1,2,3 থেকে নির্বাচন করুন।";
            } else {
              stepData.payment = paymentMap[text];
              stepData.step = "txid";
              reply = `আপনার Transaction ID লিখুন (${stepData.payment} Payment):`;
            }
            break;

          case "txid":
            stepData.txid = text;
            const orderId = Date.now().toString();
            const orderData = {
              chatId,
              uid: stepData.uid,
              package: stepData.package,
              payment: stepData.payment,
              txid: stepData.txid,
              status: "Pending",
              date: new Date().toLocaleString()
            };

            await ORDERS.put(orderId, JSON.stringify(orderData));

            let userHistory = await USERS.get(chatId) || "[]";
            userHistory = JSON.parse(userHistory);
            userHistory.push(orderId);
            await USERS.put(chatId, JSON.stringify(userHistory));

            delete userStep[chatId];
            reply = `অর্ডার জমা হয়েছে!\nঅর্ডার আইডি: ${orderId}\nStatus: Pending\n\nSupport: @rifatbro22`;
            break;
        }
      }

      // ================================
      // User Commands
      // ================================
      else if (text === "/start") {
        reply = `স্বাগতম! ডায়মন্ড অর্ডার করতে /order ব্যবহার করুন।\nঅর্ডার হিস্টোরি দেখতে /history এবং ব্যালান্স দেখতে /balance ব্যবহার করুন।\nপ্রাইস লিস্ট দেখতে /packages ব্যবহার করুন।`;
      }

      else if (text === "/order") {
        userStep[chatId] = { step: "uid" };
        reply = "আপনার Free Fire UID লিখুন:";
      }

      else if (text === "/packages") {
        reply = `ডায়মন্ড ও প্যাকেজ প্রাইস লিস্ট দেখার জন্য /order কমান্ড ব্যবহার করুন। সব মেসেজ বাংলায় প্রদর্শিত হবে।`;
      }

      else if (text === "/balance") {
        const history = await USERS.get(chatId) || "[]";
        const orderIds = JSON.parse(history);
        let totalDiamond = 0, pending = 0;
        for (let oid of orderIds) {
          const order = await ORDERS.get(oid);
          if (!order) continue;
          const data = JSON.parse(order);
          if (data.status === "Confirmed") totalDiamond += parseInt(data.package.split("💎")[0]);
          else if (data.status === "Pending") pending += 1;
        }
        reply = `মোট ডায়মন্ড: ${totalDiamond}\nPending অর্ডার: ${pending}`;
      }

      else if (text === "/history") {
        const history = await USERS.get(chatId) || "[]";
        const orderIds = JSON.parse(history);
        if (orderIds.length === 0) reply = "আপনার কোনো অর্ডার নেই।";
        else {
          let msg = "আপনার অর্ডার হিস্টোরি:\n";
          for (let oid of orderIds) {
            const order = await ORDERS.get(oid);
            if (!order) continue;
            const data = JSON.parse(order);
            msg += `\nOrderID: ${oid}\nUID: ${data.uid}\nPackage: ${data.package}\nPayment: ${data.payment}\nTXID: ${data.txid}\nStatus: ${data.status}\nDate: ${data.date}\n`;
          }
          reply = msg;
        }
      }

      // ================================
      // Admin Login
      // ================================
      else if (text === "/adminlogin") {
        adminStep[chatId] = { step: "username" };
        reply = "অ্যাডমিন লগইন: Username লিখুন:";
      }

      else if (adminStep[chatId] && adminStep[chatId].step === "username") {
        if (text === ADMIN_USERNAME) {
          adminStep[chatId].step = "password";
          reply = "Password লিখুন:";
        } else {
          delete adminStep[chatId];
          reply = "❌ ভুল Username!";
        }
      }

      else if (adminStep[chatId] && adminStep[chatId].step === "password") {
        if (text === ADMIN_PASSWORD) {
          adminSessions[chatId] = true;
          reply = "✅ Admin Login সফল হয়েছে!";
        } else {
          reply = "❌ ভুল Password!";
        }
        delete adminStep[chatId];
      }

      // ================================
      // Admin Commands
      // ================================
      else if (text === "/admin") {
        if (!adminSessions[chatId]) reply = "🔒 Admin Login প্রয়োজন। /adminlogin ব্যবহার করুন।";
        else reply = "Admin Menu:\n/pending - Pending অর্ডার\n/confirm <OrderID> - Confirm\n/reject <OrderID> - Reject\n/stats - স্ট্যাটাস";
      }

      else if (text.startsWith("/pending")) {
        if (!adminSessions[chatId]) { reply = "🔒 Admin Login প্রয়োজন।"; }
        else {
          let keys = await ORDERS.list();
          let msg = "Pending অর্ডার:\n";
          for (let k of keys.keys) {
            const order = await ORDERS.get(k.name);
            const data = JSON.parse(order);
            if (data.status === "Pending") {
              msg += `\nOrderID: ${k.name}\nUID: ${data.uid}\nPackage: ${data.package}\nPayment: ${data.payment}\nTXID: ${data.txid}\n`;
            }
          }
          reply = msg || "কোনো Pending অর্ডার নেই।";
        }
      }

      else if (text.startsWith("/confirm") || text.startsWith("/reject")) {
        if (!adminSessions[chatId]) { reply = "🔒 Admin Login প্রয়োজন।"; }
        else {
          const parts = text.split(" ");
          if (parts.length !== 2) reply = "সঠিক কমান্ড: /confirm <OrderID>";
          else {
            const orderId = parts[1];
            const order = await ORDERS.get(orderId);
            if (!order) reply = "Order পাওয়া যায়নি!";
            else {
              const data = JSON.parse(order);
              data.status = text.startsWith("/confirm") ? "Confirmed" : "Rejected";
              await ORDERS.put(orderId, JSON.stringify(data));

              // Notify user
              await fetch(`${TELEGRAM_API}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chat_id: data.chatId, text: `আপনার অর্ডার (${orderId}) ${data.status} হয়েছে।` }),
              });

              reply = `অর্ডার ${orderId} ${data.status} হয়েছে।`;
            }
          }
        }
      }

      // ================================
      // Send Reply
      // ================================
      await fetch(`${TELEGRAM_API}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: reply }),
      });

      return new Response("OK", { status: 200 });
    }

    return new Response("Telegram Bot Webhook চলছে!");
  }
};
