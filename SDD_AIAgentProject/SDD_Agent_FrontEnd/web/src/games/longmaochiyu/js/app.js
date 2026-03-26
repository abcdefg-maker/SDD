var app;

var mainContainer;

var field;

var cache;

var screenHelpRotate;
var screenUseChrome;

var linkLastTime = Date.now();
var linkDelay = 1000;

var App = function() {
    App.instance = this;
    app = this;

    this.screensContainer = null;
    this.windowsContainer = null;
    this.currentScreen = null;
    this.windows = [];

    this.level = null;

    this.forUpdate = [];
    this.relativeElements = [];
    this.changeAudioModeListeners = [];
    this.onKeyPressListeners = [];

    this.swipePoint = null;
    this.onSwipe = [];
};

App.prototype.preload = function() {

};

App.prototype.create = function() {
    var self = this;

    // 从全局变量获取 preloaderBackground（由 load 状态创建）
    this.preloaderBackground = window._preloaderBackground;
    delete window._preloaderBackground;

    this.mainBackground = game.add.sprite(0, 0, 'background_main');
    mainContainer.add(this.mainBackground);
    this.mainBackground.width = 722;
    this.mainBackground.height = 962;
    this.mainBackground.anchor.setTo(0.5);
    this.mainBackground.sendToBack();
    this.mainBackground.smoothed = false;

    this.screensContainer = game.add.group(mainContainer);
    this.windowsContainer = game.add.group(mainContainer);
    this.levelContainer = game.add.group(mainContainer);
    this.waterContainer = game.add.group(mainContainer);

    this.arcOver = game.add.sprite(0, 0, 'field_arc');
    mainContainer.add(this.arcOver);
    this.arcOver.anchor.setTo(0.5);
    //this.arcOver.smoothed = false;

    this.initCache();
    this.initLevelsInfo();
    this.initWater();

    game.input.onDown.add(this.onInputDown, this);
    game.input.onUp.add(this.onInputUp, this);
    //game.input.keyboard.addCallbacks(this, null, null, this.onKeyPress);

    var keys = [Phaser.KeyCode.Q, Phaser.KeyCode.ENTER, Phaser.KeyCode.SPACEBAR, Phaser.KeyCode.W, Phaser.KeyCode.A, Phaser.KeyCode.S, Phaser.KeyCode.D, Phaser.KeyCode.UP, Phaser.KeyCode.DOWN, Phaser.KeyCode.LEFT, Phaser.KeyCode.RIGHT];
    for (var i = 0; i < keys.length; i++) {
        var key = game.input.keyboard.addKey(keys[i]);
        key.onDown.add(this.onKeyDown, this);
    }

    this.isPause = false;

    var w;
    w = new ScreenMainMenu();
    w.init();
    w.goShow('from_preloader');
    this.currentScreen = w;

    w = new ScreenLevelSelect();
    w.init();

    w = new ScreenGame();
    w.init();

    w = new WindowPause();
    w.init();

    w = new WindowLevelComplete();
    w.init();

    for (var i = 0; i < this.changeAudioModeListeners.length; i++) this.changeAudioModeListeners[i]();

    this.initTail();

    this.screenOver = game.add.sprite(0, 0, 'gui_screen_over');
    mainContainer.add(this.screenOver);
    this.screenOver.width = 720;
    this.screenOver.height = 960;
    this.screenOver.anchor.setTo(0.5);
    this.screenOver.visible = false;

    //game.renderer.renderSession.roundPixels = true;
    //game.cache.getBaseTexture('texture_atlas_walls').scaleMode = PIXI.scaleModes.NEAREST;
    game.clearBeforeRender = false;
    game.antialias = false;
    //new Editor();

    var backgroundMusic = game.add.audio('background', 1, true, true);
    backgroundMusic.play();
    backgroundMusic.loopFull();

    // var levels = [];
    // var s = '{"objects":[{"key":"decoration","i":0,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":1,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":2,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":2,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":3,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":4,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":5,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":6,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":7,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":8,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":6,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":5,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":4,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":3,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"cat","segments":[{"key":"cat_segment","i":6,"j":9,"kind":"head"},{"key":"cat_segment","i":6,"j":10,"kind":"body"},{"key":"cat_segment","i":6,"j":11,"kind":"body"},{"key":"cat_segment","i":5,"j":11,"kind":"body"},{"key":"cat_segment","i":4,"j":11,"kind":"back"}]},{"key":"fish","i":4,"j":8},{"key":"fish","i":2,"j":6},{"key":"decoration","i":3,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":3,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":4,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":5,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":6,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":9,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":8,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":6,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":5,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":2,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":1,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":0,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":1,"j":12,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":2,"j":12,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":2,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":2,"j":9,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":1,"j":9,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":1,"j":8,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":0,"j":8,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":0,"j":9,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":0,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":1,"j":7,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":1,"j":10,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":3,"j":12,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":2,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":3,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":3,"j":14,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":4,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":5,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":5,"j":14,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":6,"j":14,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":6,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":12,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":8,"j":12,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":8,"j":11,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":9,"j":12,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":8,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":9,"j":13,"info":{"type":"back","kind":"wall"}},{"key":"decoration","i":7,"j":14,"info":{"type":"back","kind":"wall"}},{"key":"spike","i":0,"j":7},{"key":"spike","i":8,"j":10},{"key":"stairs","i":8,"j":6},{"key":"decoration","i":7,"j":7,"info":{"type":"normal","kind":"plant","o":"v","n":2,"flipX":false,"shiftX":0,"shiftY":0}},{"key":"decoration","i":3,"j":9,"info":{"type":"normal","kind":"plant","o":"h","n":4,"flipX":true,"shiftX":0,"shiftY":0}},{"key":"decoration","i":9,"j":11,"info":{"type":"back","kind":"plant","o":"v","n":6,"flipX":false,"shiftX":0,"shiftY":0}},{"key":"decoration","i":2,"j":8,"info":{"type":"back","kind":"plant","o":"h","n":1,"flipX":true,"shiftX":0,"shiftY":-30}},{"key":"decoration","i":10,"j":13,"info":{"type":"back","kind":"plant","o":"h","n":3,"flipX":true,"shiftX":0,"shiftY":-30}},{"key":"decoration","i":8,"j":11,"info":{"type":"normal","kind":"plant","o":"v","n":4,"flipX":false,"shiftX":0,"shiftY":0}},{"key":"decoration","i":6,"j":11,"info":{"type":"normal","kind":"plant","o":"v","n":6,"flipX":false,"shiftX":0,"shiftY":0}},{"key":"decoration","i":4,"j":11,"info":{"type":"normal","kind":"plant","o":"v","n":5,"flipX":false,"shiftX":0,"shiftY":0}},{"key":"decoration","i":3,"j":11,"info":{"type":"normal","kind":"plant","o":"v","n":1,"flipX":false,"shiftX":0,"shiftY":0}},{"key":"decoration","i":1,"j":8,"info":{"type":"normal","kind":"plant","o":"v","n":2,"flipX":false,"shiftX":0,"shiftY":0}}],"cat":{"key":"cat","segments":[{"key":"cat_segment","i":6,"j":9,"kind":"head"},{"key":"cat_segment","i":6,"j":10,"kind":"body"},{"key":"cat_segment","i":6,"j":11,"kind":"body"},{"key":"cat_segment","i":5,"j":11,"kind":"body"},{"key":"cat_segment","i":4,"j":11,"kind":"back"}]}}';
    // for(var i = 0; i < 41; i++)
    // {
    // 	var levelData = {num:i, buildString:s};
    // 	levels.push(levelData);
    // }
    // console.log(JSON.stringify(levels));

    //new File([], 'xxx.txt');

    //         var style = { font: "25px Arial", fill: "#FFFFFF", align: "center" };
    //         this.debugText = game.add.text(0, 5, "--", style);
    //         this.debugText.anchor.set(0.5);
    //         mainContainer.add(this.debugText);
    //         this.addRelativeElement(this.debugText, 50, 50, 'left', 'top');
    // game.time.advancedTiming = true;

    // this.lastFrameTime = Date.now();
    // this.lastFrameN = 0;

    //game.time.desiredFps = 30;

    this.do('memory_load');

    mainContainer.bringToTop(screenHelpRotate);
    mainContainer.bringToTop(screenUseChrome);
};

App.prototype.render = function() {
    //game.debug.text('--', 100, 100, "#FFFFFF");
};

App.prototype.update = function() {
    for (var i = 0; i < this.forUpdate.length; i++) this.forUpdate[i].f.call(this.forUpdate[i].obj);

    // console.log(game.time.fps, game.tweens.getAll().length);

    this.lastFrameN++;
    // if(this.lastFrameN == 20)
    // {
    // 	var frameTime = Date.now();
    // 	var fps = ~~Math.round(1000 * this.lastFrameN / (frameTime - this.lastFrameTime));
    // 	this.lastFrameTime = frameTime;

    // 	this.lastFrameN = 0;

    // 	this.debugText.setText(fps + ' ' + game.tweens.getAll().length + ' ' + this.screensContainer.length);
    // }
};

App.prototype.do = function(action, data) {
    if (action == 'on_action_more_games') {
        var time = Date.now();
        if (time - linkLastTime < linkDelay) return;
        linkLastTime = time;

        api.actionMoreGames();
    }

    if (action == 'memory_load') {
        var data = localStorage.getItem('longcat_journey_save');

        if (data == null) this.do('memory_save');
        else {
            data = JSON.parse(data);
            for (var i = 0; i < data.length; i++) {
                var d = data[i];
                this.levelsInfo[i].avaiable = d.avaiable;
                this.levelsInfo[i].stars = d.stars;
            }

            if (this.levelsInfo[1].avaiable) parametrs.isTutorialComplete = true;
        }
    }

    if (action == 'memory_save') {
        var data = [];
        for (var i = 0; i < 41; i++) {
            var info = this.getLevelInfo(i);
            data.push({
                num: info.num,
                avaiable: info.avaiable,
                stars: info.stars
            });
        }

        localStorage.setItem('longcat_journey_save', JSON.stringify(data));
    }
};

App.prototype.setHelpScreen = function(key, action) {
    if (key == 'rotate') {
        if (screenHelpRotate == undefined || screenHelpRotate == null) return;
        if (action == 'show') screenHelpRotate.visible = true;
        if (action == 'hide') screenHelpRotate.visible = false;
    }

    if (key == 'use_chrome') {
        if (screenUseChrome == undefined || screenUseChrome == null) return;
        if (action == 'show') screenUseChrome.visible = true;
        if (action == 'hide') screenUseChrome.visible = false;
    }
};

App.prototype.shutdown = function() {

};

App.prototype.initLevelsInfo = function() {
    this.levelsSteps = [6, 11, 11, 15, 15, 23, 21, 21, 26, 18, 28,
        23, 32, 17, 19, 14, 15, 13, 17, 18, 16,
        20, 22, 30, 20, 31, 32, 23, 50, 37, 45,
        34, 12, 42, 44, 43, 23, 13, 31, 50, 75
    ]; // 29

    var levelsCount = 41;
    this.levelsInfo = [];

    var levelsBuildData = game.cache.getJSON('levels');

    for (var i = 0; i < levelsCount; i++) {
        var isAvaiable = i == 0;

        var levelInfo = {
            num: i,
            avaiable: isAvaiable,
            stars: 0,
            buildString: levelsBuildData[i].buildString,
            steps: this.levelsSteps[i]
        };
        this.levelsInfo.push(levelInfo);
    }
};

App.prototype.initWater = function() {
    this.waterBackground = game.add.sprite(0, 0, 'gui_water_bg');
    this.waterContainer.add(this.waterBackground);
    this.waterBackground.width = 750;
    this.waterBackground.anchor.setTo(0.5, 1);
    //this.waterBackground.renderable = false;

    var timelines = [];
    timelines['from_preloader'] = new TweenAnimationTimeline(1, {
            y: 1280,
            scaleY: 1
        }, Phaser.Easing.Cubic.InOut,
        18, {
            y: 480,
            scaleY: 1.077
        }, Phaser.Easing.Cubic.Out,
        22, {
            y: 480,
            scaleY: 1
        });
    timelines['flurry'] = new TweenAnimationTimeline(1, {
            scaleY: 1
        }, Phaser.Easing.Linear.None,
        3, {
            scaleY: 1
        }, Phaser.Easing.Linear.None,
        5, {
            scaleY: 1.054
        }, Phaser.Easing.Linear.None,
        8, {
            scaleY: 1
        }, Phaser.Easing.Linear.None,
        10, {
            scaleY: 1
        }, Phaser.Easing.Linear.None,
        15, {
            scaleY: 1.070
        }, Phaser.Easing.Linear.None,
        20, {
            scaleY: 1.0
        }, Phaser.Easing.Linear.None,
        23, {
            scaleY: 1.023
        });

    this.waterTweenAnimation = new TweenAnimation(this.waterBackground, timelines);
};

App.prototype.initTail = function() {
    this.tail = {
        state: 'hide'
    };
    this.tail.sprite = SpriteLoader.createAnimatedSprite(0, 0, 'hand_swipe_tail_0001');
    mainContainer.add(this.tail.sprite);
    this.tail.sprite.pivot.x = 43 / 2;
    this.tail.sprite.pivot.y = 537;
    var frameKeys = generateSpriteFrameKeys('hand_swipe_tail_', 1, 15, '', 4);
    this.tail.anim = new SpriteAnimation(this.tail.sprite, 'anim', frameKeys, 30, false);
    this.tail.anim.frame = 0;
    this.tail.anim.onComplete.add(function(target) {
        this.tail.state = 'hide';
        this.tail.sprite.alpha = 0;
    }, this);
    this.tail.sprite.alpha = 0;
};

App.prototype.initCache = function() {
    cache = new Cache();

    // WallsBack
    var decorationWallsBack = ['0000', '1000', '0100', '0010', '0001', '1100', '0110', '0011', '1001', '1111'];
    for (var i = 0; i < decorationWallsBack.length; i++) {
        var key = decorationWallsBack[i];
        cache.createCacheSimpleSprite('texture_atlas', 'wall_back/wall_' + key, {}, 'wall_back_' + key, 1);
    }

    // WallsNormal
    var decorationWallsNormal = ['0000', '1000', '0100', '0010', '0001', '1100', '0110', '0011', '1001', '0111', '1011', '1101', '1110', '1010', '0101', '1111'];
    for (var i = 0; i < decorationWallsNormal.length; i++) {
        var key = decorationWallsNormal[i];
        var f = ((i + 1) < 10 ? '000' : '00') + (i + 1);
        //console.log(f, key);
        cache.createCacheSimpleSprite('texture_atlas', 'wall_normal/wall_' + f, {}, 'wall_normal_' + key, 1);
    }

    // WallWater
    cache.createCacheSimpleSprite('texture_atlas', 'wall_water', {}, 'wall_water', 10);

    // Plants
    var decorationPlants = ['h_1', 'h_2', 'h_3', 'h_4', 'h_5', 'h_6', 'h_7',
        'v_1', 'v_2', 'v_3', 'v_4', 'v_5', 'v_6'
    ];
    for (var i = 0; i < decorationPlants.length; i++) {
        var key = decorationPlants[i];
        cache.createCacheSimpleSprite('texture_atlas', 'plants_back_' + key, {}, 'plants_back_' + key, 1);
        cache.createCacheSimpleSprite('texture_atlas', 'plants_normal_' + key, {}, 'plants_normal_' + key, 1);
    }

    // Spike & Fish
    cache.createCacheSimpleSprite('texture_atlas', 'spike', {
        anchor: 0.5
    }, 'spike', 1);
    cache.createCacheSimpleSprite('texture_atlas', 'fish', {
        anchor: 0.5
    }, 'fish', 7);

    // Stairs
    cache.createCacheSimpleSprite('texture_atlas', 'stairs_section', {
        anchor: 0.5
    }, 'stairs_section', 1);
    cache.createCacheSimpleSprite('texture_atlas', 'stairs_light', {
        pivotX: 176 / 2,
        pivotY: 0
    }, 'stairs_light', 1);

    // Blocks
    cache.createCacheSimpleSprite('texture_atlas', 'block_x1', {
        pivotX: 30,
        pivotY: 30
    }, 'block_x1', 2);
    cache.createCacheSimpleSprite('texture_atlas', 'block_x2', {
        pivotX: 30,
        pivotY: 30
    }, 'block_x2', 2);
    cache.createCacheSimpleSprite('texture_atlas', 'block_x3', {
        pivotX: 30,
        pivotY: 30
    }, 'block_x3', 2);
};

App.prototype.onInputDown = function(pointer) {
    this.swipePoint = pointer.position.clone();

    if (this.currentScreen.name == 'screen_main_menu' && this.currentScreen.state == 'show_credits') this.currentScreen.setCredits('hide');
};

App.prototype.onInputUp = function(pointer) {
    var p = pointer.position.clone();

    if (this.swipePoint != null && Util.distance(this.swipePoint.x, this.swipePoint.y, p.x, p.y) > parametrs.innerWidth / 100) {
        var angle = Phaser.Math.radToDeg(Phaser.Point.angle(p, this.swipePoint));
        if (angle < 0) angle = 360 + angle;
        //// console.log(angle);
        if (!screenHelpRotate.visible)
            for (var i = 0; i < this.onSwipe.length; i++) this.onSwipe[i].f.call(this.onSwipe[i].c, this.swipePoint, p, angle);

        //var lP = mainContainer.toLocal(this.swipePoint);
        //this.showSwipeTail(lP.x, lP.y, angle);
    }
};

App.prototype.onKeyDown = function(key) {
    this.level.onKeyDown(key);
};

App.prototype.setPause = function(v) {
    if (this.isPause != v) {
        this.isPause = v;
    }
}

App.prototype.switchScreen = function(name) {
    var self = this;

    var targetScreen = this.getWindow(name);

    if (this.currentScreen.state == 'show' && targetScreen.state == 'hide') {
        this.currentScreen.goHide('to_' + name);
        targetScreen.goShow('from_' + this.currentScreen.name);
        this.currentScreen = targetScreen;

        Util.setTimer(function() {
            self.playSound('sound_change_screen');
        }, 8 / 30 * 1000);
    }
};

App.prototype.getWindow = function(name) {
    for (var i = 0; i < this.windows.length; i++) {
        if (this.windows[i].name == name) return this.windows[i];
    }

    return null;
};

App.prototype.getLevelInfo = function(n) {
    if (n < 0 || n > this.levelsInfo.length - 1) return null;

    return this.levelsInfo[n];
}

App.prototype.addRelativeElement = function(object, x, y, wAlign, hAlign) {
    if (wAlign == undefined) wAlign = 'center';
    if (hAlign == undefined) hAlign = 'center';
    var element = {
        object: object,
        x: x,
        y: y,
        wAlign: wAlign,
        hAlign: hAlign
    };
    this.relativeElements.push(element);

    this.updateRelativeElement(element);
};

App.prototype.updateRelativeElement = function(element) {
    var pX = element.x;
    var pY = element.y;

    var scaleF = 1 / mainContainer.scale.x;
    //// console.log('scaleF: ' + scaleF);

    var halfW = game.width / 2 * scaleF;
    var halfH = game.height / 2 * scaleF;

    if (element.wAlign == 'left') pX -= halfW;
    if (element.wAlign == 'right') pX += halfW;
    if (element.hAlign == 'top') pY -= halfH;
    if (element.hAlign == 'bottom') pY += halfH;
    //// console.log("pX: " + pX + ", pY: " + pY);
    element.object.x = pX;
    element.object.y = pY;
};

App.prototype.setMuteAll = function(v) {
    if (!v && parametrs.audioMode == 'off') v = true;

    // console.log('mute: ' + v);
    game.sound.mute = v;
};

App.prototype.setAudioMode = function(mode) {
    if (mode == 'toggle') mode = (parametrs.audioMode == 'on') ? 'off' : 'on';
    parametrs.audioMode = mode;

    for (var i = 0; i < this.changeAudioModeListeners.length; i++) this.changeAudioModeListeners[i]();

    game.sound.mute = !(parametrs.audioMode == 'on');
};

App.prototype.updateResize = function() {
    for (var i = 0; i < this.relativeElements.length; i++) this.updateRelativeElement(this.relativeElements[i]);
};

App.prototype.addForUpdate = function(f, obj) {
    this.forUpdate.push({
        f: f,
        obj: obj
    });
};

App.prototype.removeForUpdate = function(f) {
    var u = this.getForUpdate(f);
    if (u != null) this.forUpdate.splice(this.forUpdate.indexOf(u), 1);
};

App.prototype.getForUpdate = function(f) {
    for (var i = 0; i < this.forUpdate.length; i++)
        if (this.forUpdate[i].f == f) return this.forUpdate[i];
    return null;
};

App.prototype.playSound = function(key, volume) {
    if (volume == undefined) volume = 1.0;
    var sound = game.add.audio(key, volume);
    sound.play();
    /*var sound = new Howl({
      urls: ['assets/audio/'+key+'_wav.wav', 'assets/audio/'+key+'_wav.mp3']
    });
    sound.play();*/
};

App.prototype.setSoundCatSleep = function(m) {
    if (m == 'on') {
        this.soundCatSleep = game.add.audio('sound_cat_sleep', 1, true, true);
        this.soundCatSleep.play();
        this.soundCatSleep.loopFull();
    } else if (m = 'off') {
        this.soundCatSleep.destroy();
        this.soundCatSleep = null;
    }
};

App.prototype.showSwipeTail = function(x, y, a) {
    //if(this.tail.state == 'hide')
    //{
    this.tail.state = 'show';

    this.tail.sprite.alpha = 1;
    this.tail.sprite.x = x;
    this.tail.sprite.y = y;
    this.tail.sprite.angle = a + 90;

    this.tail.anim.frame = 0;
    this.tail.anim.play();
    //}
};

App.instance = null;
App.getInstance = function() {
    return App.instance;
};