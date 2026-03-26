var stateLoad = {
    screenBg: null,
    logo: null,
    preloaderBar: null,
    preloaderBarBorder: null,
    preloaderContainer: null,

    text: null,

    nnn: 20,

    isBlockGame: false,


    preload: function() {
        var device = game.device;

        //this.preloaderContainer = game.add.group(mainContainer);
        //App.getInstance().preloader.barContainer = this.preloaderContainer;
        this.barStartX = -342;

        // 创建 preloaderBackground 并存储在全局变量中
        // 因为此时 App 状态还未实例化，不能使用 App.getInstance()
        this.preloaderBackground = game.add.sprite(0, 0, 'preloader_background');
        mainContainer.add(this.preloaderBackground);
        this.preloaderBackground.width = 720;
        this.preloaderBackground.height = 960;
        this.preloaderBackground.anchor.setTo(0.5);

        this.logo = game.add.sprite(0, 0, 'logo');
        mainContainer.add(this.logo);
        this.logo.anchor.setTo(0.5);
        this.logo.y = -114;

        this.bar = game.add.sprite(0, 0, 'preloader_bar');
        mainContainer.add(this.bar);
        this.bar.anchor.setTo(0.5);
        this.bar.x = this.barStartX;
        this.bar.y = 70;

        this.barOver = game.add.sprite(0, 0, 'preloader_bar_over');
        mainContainer.add(this.barOver);
        this.barOver.anchor.setTo(0.5);
        this.barOver.x = -240 - 50;
        this.barOver.y = 70;

        game.load.crossOrigin = 'anonymous';

        game.load.onFileComplete.add(fileComplete, this);

        if (api && api.logoData && api.logoData.image) game.load.image('sponsor_logo', api.logoData.image);

        // 加载所有单独的精灵图片（替代精灵图集）
        SpriteLoader.loadAll(game);

        game.load.json('levels', 'assets/levels.json');

        // game.load.audio('music_background', ['assets/audio/background.ogg', 'assets/audio/background.m4a']);

        var sounds = ['sound_button_click', 'sound_button_over', 'sound_cat_eat', 'sound_cat_move', 'sound_cat_sleep',
            'sound_change_screen', 'sound_restart', 'sound_fall', 'sound_star_1', 'sound_star_2', 'sound_star_3',
            'sound_undo', 'sound_win', 'background', 'sound_error_move'
        ];
        var formats = ['m4a', 'ogg'];

        for (var i = 0; i < sounds.length; i++) {
            var key = sounds[i];
            var a = [];
            for (var j = 0; j < formats.length; j++) a.push('assets/audio/' + key + '.' + formats[j]);
            game.load.audio(key, a);
            //console.log(a);
        }

        // =================================================================
        screenHelpRotate = game.add.group(mainContainer);
        screenHelpRotate.visible = false;
        sprite = game.add.sprite(0, 0, 'preloader_background');
        sprite.inputEnabled = true;
        screenHelpRotate.add(sprite);
        sprite.anchor.setTo(0.5);
        sprite.angle = -90;
        sprite.width = 960;
        sprite.height = 720;
        sprite = game.add.sprite(0, 0, 'help_rotate');
        screenHelpRotate.add(sprite);
        sprite.anchor.setTo(0.5);
        sprite.angle = -90;

        screenUseChrome = game.add.group(mainContainer);
        screenUseChrome.visible = false;
        sprite = game.add.sprite(0, 0, 'preloader_background');
        sprite.inputEnabled = true;
        screenUseChrome.add(sprite);
        sprite.anchor.setTo(0.5);
        sprite.width = 960;
        sprite.height = 720;
        sprite = game.add.sprite(0, 0, 'help_use_chrome');
        screenUseChrome.add(sprite);
        sprite.anchor.setTo(0.5);

        var isS5 = window.navigator.userAgent.indexOf("SM-G900") > -1;
        var isDefaultBrowser = window.navigator.userAgent.indexOf("SamsungBrowser") > -1;
        this.isBlockGame = isS5 && isDefaultBrowser;
        //this.isBlockGame = true;

        // 直接设置可见性，因为此时 App 状态还未实例化
        if (this.isBlockGame) screenUseChrome.visible = true;
    },

    create: function() {
        var self = this;

        if (this.isBlockGame) return;

        Util.setTimer(function() {
            self.barOver.destroy();

            var time = 15 / 30 * 1000;
            var ease = Phaser.Easing.Cubic.In;
            Util.tweenTo(self.logo, time, {
                y: -957
            }, 0, ease, function() {
                self.startGame();
            });
            Util.tweenTo(self.bar, time, {
                y: -773
            }, 0, ease);
        }, 1000);
    },

    startGame: function() {
        this.logo.destroy();
        this.bar.destroy();
        this.barOver.destroy();

        // 将 preloaderBackground 存储在全局变量中，供 App 状态使用
        window._preloaderBackground = this.preloaderBackground;

        game.state.start('app');
    },

    update: function() {
        if (this.nnn > 0) {
            this.nnn--;
            resize();
        }
    },

    shutdown: function() {
        // console.log('Destroy: Load');
    }
};

function fileComplete(progress, cacheKey, success, totalLoaded, totalFiles) {
    this.bar.x = this.barStartX + progress / 100 * 342;

    //this.text.setText(progress + '%');
}