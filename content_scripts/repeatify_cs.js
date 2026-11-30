(() => {
  browser.storage.local.clear();
  // use anywhere
  let video = document.querySelector("video");
  let image = document.querySelector("#player #song-image img");
  let imageSmall = document.querySelector("img.image.style-scope.ytmusic-player-bar");
  let timeVideo = document.querySelector('.time-info.style-scope.ytmusic-player-bar');

  let flagVideo = false;
  let flagImage = false;
  // use when browser get refresh / first load!
  const observeVideo = new MutationObserver((entries) => {
    entries.forEach((e) => {
      if (
        e.target.nodeName.includes("VIDEO") &&
        e.attributeName.includes("src")
      ) {
        video = document.querySelector("video");
        flagVideo = true;
        // observeVideo.disconnect();

        checkStorage(video);
        obsChangeSong(video);

        document.querySelector(".playback-rate").hidden = false;
        document.querySelector(".repeat").hidden = true;
      }
      
      if (e.target.nodeName.includes("IMG")) {
        browser.storage.local.set({ defaultImg: e.target.src }); // for first load
        obsChangeSongImg(image, imageSmall);
        flagImage = true;
        // observeVideo.disconnect();
      }

      if (flagVideo && flagImage) {
        observeVideo.disconnect();
      }
    });
  });
  observeVideo.observe(document.querySelector("#player"), optObsVideo);

  function playPause() {
    if (video.paused) {
      video.play().catch((e) => {
        alert("Please click anywhere...");
        console.error("Can't use autoplay : ", e);
      });
    } else {
      video.pause();
    }
  }

  function repeatRecent(n) {
    cleanupHandlers(video);

    repeatCount = n;
    video.loop = n > 0;
    currentSrc = video.src;

    if (n > 0) {
      let lastTime = 0;
      videoTimeUpdateHandler = () => {
        // need more safe for checking currentTime, but at least it works!
        if (
          Math.abs(video.currentTime - lastTime) > 0.5 &&
          video.currentTime < 0.1 &&
          currentSrc == video.src
        ) {
          repeatCount--;
          browser.storage.local.set({ leftRepeat: repeatCount });

          if (repeatCount <= 0) {
            video.loop = false;
            cleanupHandlers(video);

            browser.storage.local.get(["every"], (data) => {
              if (data.every) {
                videoEndedHandler = () => {
                  browser.storage.local.set({ leftRepeat: n });
                  repeatRecent(n);
                };
                video.addEventListener("ended", videoEndedHandler);
              }
            });
          }
        } else {
          if (currentSrc != video.src) {
            repeatCount = n;
            video.loop = n > 0;
            currentSrc = video.src;
          }
        }

        lastTime = video.currentTime;
      };

      video.addEventListener("timeupdate", videoTimeUpdateHandler);
    }
  }

  function loop(isLoop) {
    video.loop = isLoop;
    if (isLoop) {
      cleanupHandlers(video);
    } else {
      browser.storage.local.get(["leftRepeat"], (data) => {
        const left = parseInt(data.leftRepeat);
        if (left > 0) {
          repeatRecent(left);
        }
      });
    }
  }

  function changeImage(isSfw) {
    if (isSfw) {
      changeImageRandom(image, imageSmall);
    } else {
      browser.storage.local.get(["defaultImg"], (data) => {
        image.src = data.defaultImg;
        imageSmall.src = data.defaultImg;
      });
    }
  }

  function setTime(timeType) {
    const time = timeVideo.textContent.trim().split(" / ")[0];
    if (timeType === "start") {
      browser.storage.local.get(["endTime"], (data) => {
        const endTime = data.endTime;
        if ((time < endTime) || !endTime) {
          browser.storage.local.set({ startTime: time });
        }
      });
    } else if (timeType === "end") {
      browser.storage.local.get(["startTime"], (data) => {
        const startTime = data.startTime;
        if ((time > startTime) && startTime) {
          browser.storage.local.set({ endTime: time });
        }
      });
    }
  }

  function playRepeatTime() {
    browser.storage.local.get(["startTime", "endTime"], (data) => {
      const startTime = data.startTime;
      const endTime = data.endTime;
      if (startTime && endTime) {
        video.currentTime = timeToSeconds(startTime);
        video.play();

        if (videoTimeUpdateHandlerRepeatTime) {
          video.removeEventListener("timeupdate", videoTimeUpdateHandlerRepeatTime);
        }

        videoTimeUpdateHandlerRepeatTime = () => {
          if (video.currentTime >= timeToSeconds(endTime)) {
            video.currentTime = timeToSeconds(startTime);
          }
        };
        video.addEventListener("timeupdate", videoTimeUpdateHandlerRepeatTime);
      }
    });
  }

  function resetRepeatTime() {
    browser.storage.local.set({ startTime: null, endTime: null });
    if (videoTimeUpdateHandlerRepeatTime) {
      video.removeEventListener("timeupdate", videoTimeUpdateHandlerRepeatTime);
      videoTimeUpdateHandlerRepeatTime = null;
    }
  }

  browser.runtime.onMessage.addListener((message) => {
    if (message.action.includes("sfw")) changeImage(message.value);

    if (!video) return;

    if (message.action.includes("play-pause")) playPause();

    if (message.action.includes("repeat-recent"))
      repeatRecent(parseInt(message.value || 0));

    if (message.action.includes("loop")) loop(message.value);

    if (message.action.includes("every")) console.log(message.value);

    if (message.action.includes("start-time")) setTime(message.value);

    if (message.action.includes("end-time")) setTime(message.value);

    if (message.action.includes("play-repeat-time")) playRepeatTime();

    if (message.action.includes("reset-repeat-time")) resetRepeatTime();
  });
})();
