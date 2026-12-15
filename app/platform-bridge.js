/* Platform Bridge: Browser + MAX Mini App + VK Mini App */
(function (global) {
  var bridge = {
    env: "web",
    vkGroupUrl: "https://vk.ru/club149740492",
    init: function () {
      var params = new URLSearchParams(global.location.search || "");
      var isVk = params.has("vk_app_id") || params.has("vk_platform");
      if (isVk) {
        this.env = "vk";
        var vkGroupId = params.get("vk_group_id");
        this.vkGroupUrl = "https://vk.ru/club" + (vkGroupId || "149740492");
        if (global.vkBridge && typeof global.vkBridge.send === "function") {
          try {
            global.vkBridge.send("VKWebAppInit");
          } catch (e) {}
        }
      } else if (global.WebApp && typeof global.WebApp.ready === "function") {
        this.env = "max";
        try {
          global.WebApp.ready();
          if (global.WebApp.BackButton) {
            global.WebApp.BackButton.onClick(function () {
              global.scrollTo({ top: 0, behavior: "smooth" });
            });
          }
        } catch (e) {}
      } else if (global.vkBridge && typeof global.vkBridge.send === "function" && global.parent !== global) {
        this.env = "vk";
        try {
          global.vkBridge.send("VKWebAppInit");
        } catch (e) {}
      }
      document.documentElement.setAttribute("data-platform", this.env);
      return this.env;
    },
    copyText: function (text, onDone) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { onDone(true); },
          function () { onDone(false); }
        );
      } else {
        onDone(false);
      }
    },
    share: function (title, text, url, fallbackFn) {
      if (navigator.share) {
        navigator.share({ title: title, text: text, url: url || undefined }).catch(function () {
          fallbackFn();
        });
      } else {
        fallbackFn();
      }
    }
  };
  global.SKIBD_BRIDGE = bridge;
})(window);
