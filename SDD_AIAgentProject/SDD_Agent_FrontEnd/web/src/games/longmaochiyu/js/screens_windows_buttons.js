//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var BasicWindow = function() {
    Phaser.Group.call(this, game);


    this.app = App.getInstance();

    this.parentContainer = null;
    this.name = '';

    this.state = '';

    this.app.windows.push(this);
};
BasicWindow.prototype = Object.create(Phaser.Group.prototype);
BasicWindow.prototype.constructor = BasicWindow;

BasicWindow.prototype.init = function(data) {
    this.hide();
};

BasicWindow.prototype.goShow = function(type, onC) {
    if (this.state == 'hide') {
        this.state = 'go_show';

        this.visible = true;
        this.parentContainer.add(this);
        this.renderable = true;
    }
};

BasicWindow.prototype.goHide = function(type, onC) {
    if (this.state == 'show') {
        this.state = 'go_hide';
    }
};

BasicWindow.prototype.show = function(type) {
    this.state = 'show';
};

BasicWindow.prototype.hide = function(type) {
    this.state = 'hide';

    this.visible = false;
    this.parentContainer.remove(this);
    this.renderable = false;
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var BasicButton = function(parent, key, onC) {
    Phaser.Group.call(this, game);


    parent.add(this);

    this.onC = null;
    if (onC != undefined) this.onC = onC;

    this.app = App.getInstance();

    this.key = key;

    var imageKey = SpriteLoader.frameToKey(key);
    this.sprite = game.add.sprite(0, 0, imageKey);
    this.add(this.sprite);
    this.sprite.anchor.setTo(0.5);

    this.clickDelay = 500;
    this.lastClickTime = Date.now();

    this.sprite.inputEnabled = true;
    this.sprite.input.useHandCursor = true;
    this.sprite.events.onInputDown.add(this.onClick, this);
    this.sprite.events.onInputOver.add(this.onOver, this);
    this.sprite.events.onInputOut.add(this.onOut, this);

    this.isEnable = true;
    Object.defineProperty(this, 'enable', {
        get: function() {
            return this.isEnable;
        },
        set: function(v) {
            if (this.isEnable != v) {
                this.isEnable = v;
                if (this.isEnable) {
                    this.sprite.inputEnabled = true;
                    this.sprite.input.useHandCursor = true;
                } else {
                    this.sprite.inputEnabled = false;
                    this.sprite.input.useHandCursor = false;
                }
            }
        }
    });
};
BasicButton.prototype = Object.create(Phaser.Group.prototype);
BasicButton.prototype.constructor = BasicButton;

BasicButton.prototype.onClick = function(target) {
    var time = Date.now();
    if (time - this.lastClickTime < this.clickDelay) return;
    this.lastClickTime = time;

    this.app.playSound('sound_button_click');
    //// console.log(game.device.desktop);
    if (!game.device.desktop) game.add.tween(this.sprite.scale).to({
        x: [1.1, 1],
        y: [1.1, 1]
    }, 500, Phaser.Easing.Elastic.Out, true);
    if (this.onC != null) this.onC(this);
};

BasicButton.prototype.onOver = function(target) {
    if (game.device.desktop) {
        this.app.playSound('sound_button_over');
        game.add.tween(this.sprite.scale).to({
            x: 1.1,
            y: 1.1
        }, 500, Phaser.Easing.Elastic.Out, true);
    }
}

BasicButton.prototype.onOut = function(target) {
    if (game.device.desktop) game.add.tween(this.sprite.scale).to({
        x: 1,
        y: 1
    }, 500, Phaser.Easing.Elastic.Out, true);
};

BasicButton.prototype.setOnClick = function(onC) {
    this.onC = onC;
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var ButtonAudio = function(parent, keyOn, keyOff, onC) {
    Phaser.Group.call(this, game);


    var self = this;

    this.onC = onC;

    parent.add(this);

    this.app = App.getInstance();

    this.spriteAudioOn = game.add.sprite(0, 0, SpriteLoader.frameToKey(keyOn));
    this.add(this.spriteAudioOn);
    this.spriteAudioOn.anchor.setTo(0.5);

    this.spriteAudioOff = game.add.sprite(0, 0, SpriteLoader.frameToKey(keyOff));
    this.add(this.spriteAudioOff);
    this.spriteAudioOff.anchor.setTo(0.5);

    this.spriteAudioOn.inputEnabled = true;
    this.spriteAudioOn.input.useHandCursor = true;
    this.spriteAudioOn.events.onInputDown.add(this.onClick, this);
    this.spriteAudioOn.events.onInputOver.add(this.onOver, this);
    this.spriteAudioOn.events.onInputOut.add(this.onOut, this);

    this.spriteAudioOff.inputEnabled = true;
    this.spriteAudioOff.input.useHandCursor = true;
    this.spriteAudioOff.events.onInputDown.add(this.onClick, this);
    this.spriteAudioOff.events.onInputOver.add(this.onOver, this);
    this.spriteAudioOff.events.onInputOut.add(this.onOut, this);

    this.clickDelay = 500;
    this.lastClickTime = Date.now();

    // this.isEnable = true;
    // Object.defineProperty(this, 'enable', 
    // {
    // 	get: function() 
    // 	{
    // 		return this.isEnable;
    // 	},
    // 	set: function(v)
    // 	{
    // 		if(this.isEnable != v)
    // 		{
    // 			this.isEnable = v;
    // 			if(this.isEnable)
    // 			{
    // 				this.sprite.inputEnabled = true;
    // 				this.sprite.input.useHandCursor = true;
    // 			}
    // 			else
    // 			{
    // 				this.sprite.inputEnabled = false;
    // 				this.sprite.input.useHandCursor = false;
    // 			}
    // 		}
    // 	}
    // });

    this.app.changeAudioModeListeners.push(function() {
        self.spriteAudioOn.visible = false;
        self.spriteAudioOff.visible = false;

        if (parametrs.audioMode == 'on') self.spriteAudioOn.visible = true;
        if (parametrs.audioMode == 'off') self.spriteAudioOff.visible = true;
    });
};
ButtonAudio.prototype = Object.create(Phaser.Group.prototype);
ButtonAudio.prototype.constructor = ButtonAudio;

ButtonAudio.prototype.onClick = function(target) {
    var time = Date.now();
    if (time - this.lastClickTime < this.clickDelay) return;
    this.lastClickTime = time;

    this.app.playSound('sound_button_click');
    //// console.log(game.device.desktop);
    if (!game.device.desktop) game.add.tween(this.scale).to({
        x: [1.1, 1],
        y: [1.1, 1]
    }, 500, Phaser.Easing.Elastic.Out, true);
    if (this.onC != null) this.onC(this);
};

ButtonAudio.prototype.onOver = function(target) {
    if (game.device.desktop) {
        this.app.playSound('sound_button_over');
        game.add.tween(this.scale).to({
            x: 1.1,
            y: 1.1
        }, 500, Phaser.Easing.Elastic.Out, true);
    }
}

ButtonAudio.prototype.onOut = function(target) {
    if (game.device.desktop) game.add.tween(this.scale).to({
        x: 1,
        y: 1
    }, 500, Phaser.Easing.Elastic.Out, true);
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var ButtonLevelNum = function(parent, num, onC) {
    Phaser.Group.call(this, game);


    var self = this;

    parent.add(this);

    this.onC = onC;

    this.num = num;
    this.levelInfo = null;

    this.app = App.getInstance();

    this.bgNormal = game.add.sprite(0, 0, 'gui_button_level_num_bg_normal');
    this.add(this.bgNormal);
    this.bgNormal.anchor.setTo(0.5);

    this.bgLock = game.add.sprite(0, 0, 'gui_button_level_num_bg_lock');
    this.add(this.bgLock);
    this.bgLock.anchor.setTo(0.5);

    this.bgNormal.inputEnabled = true;
    this.bgNormal.input.useHandCursor = true;
    this.bgNormal.events.onInputDown.add(this.onClick, this);
    this.bgNormal.events.onInputOver.add(this.onOver, this);
    this.bgNormal.events.onInputOut.add(this.onOut, this);

    this.bgLock.inputEnabled = true;
    this.bgLock.input.useHandCursor = true;
    this.bgLock.events.onInputDown.add(this.onClick, this);
    this.bgLock.events.onInputOver.add(this.onOver, this);
    this.bgLock.events.onInputOut.add(this.onOut, this);

    this.number1 = game.add.sprite(0, 0, 'gui_numbers_button_level_num_number_0001');
    this.add(this.number1);
    var anim = Util.addAnimation(this.number1, {
        key: 'anim',
        name: 'gui/numbers/button_level_num_number_',
        n: 10,
        isCurrent: true
    });
    this.number1.pivot.x = 24 / 2;
    this.number1.pivot.y = 33 / 2;
    this.number2 = game.add.sprite(0, 0, 'gui_numbers_button_level_num_number_0001');
    this.add(this.number2);
    var anim = Util.addAnimation(this.number2, {
        key: 'anim',
        name: 'gui/numbers/button_level_num_number_',
        n: 10,
        isCurrent: true
    });
    this.number2.pivot.x = 24 / 2;
    this.number2.pivot.y = 33 / 2;

    this.stars = [createStar(-31.5, 30.5, 0.835, 20), createStar(0, 35, 1.0, 0), createStar(31.5, 30.5, 0.835, -20)];

    function createStar(x, y, scale, angle) {
        var star = game.add.sprite(x, y, 'gui_button_level_num_star');
        self.add(star);
        star.anchor.setTo(0.5);
        star.angle = angle;
        star.scale.x = star.scale.y = scale;
        return star;
    }

    this.timelines = [];
    this.timelines['anim_show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.070
            }, Phaser.Easing.Linear.None,
            4, {
                scaleXY: 0.93
            }, Phaser.Easing.Linear.None,
            7, {
                scaleXY: 1.032
            }, Phaser.Easing.Linear.None,
            10, {
                scaleXY: 1.0
            });
    this.tweenAnimation = new TweenAnimation(this, this.timelines);

    this.updateVisible();

    // this.isEnable = true;
    // Object.defineProperty(this, 'enable', 
    // {
    // 	get: function() 
    // 	{
    // 		return this.isEnable;
    // 	},
    // 	set: function(v)
    // 	{
    // 		if(this.isEnable != v)
    // 		{
    // 			this.isEnable = v;
    // 			if(this.isEnable)
    // 			{
    // 				this.sprite.inputEnabled = true;
    // 				this.sprite.input.useHandCursor = true;
    // 			}
    // 			else
    // 			{
    // 				this.sprite.inputEnabled = false;
    // 				this.sprite.input.useHandCursor = false;
    // 			}
    // 		}
    // 	}
    // });
};
ButtonLevelNum.prototype = Object.create(Phaser.Group.prototype);
ButtonLevelNum.prototype.constructor = ButtonLevelNum;

ButtonLevelNum.prototype.updateVisible = function() {
    this.levelInfo = this.app.getLevelInfo(this.num);

    this.number1.visible = false;
    this.number2.visible = false;
    this.bgLock.visible = false;
    this.bgNormal.visible = false;

    if (this.levelInfo.avaiable) {
        this.bgNormal.visible = true;

        function setNumberN(number, n) {
            number.animations.currentAnim.frame = n;
        }

        if (this.levelInfo.num < 10) {
            this.number1.visible = true;
            this.number1.x = 0;
            setNumberN(this.number1, this.levelInfo.num);
        } else {
            this.number1.visible = true;
            this.number2.visible = true;
            this.number1.x = -12;
            this.number2.x = 12;

            var s = this.levelInfo.num + "";
            setNumberN(this.number1, Number(s.charAt(0)));
            setNumberN(this.number2, Number(s.charAt(1)));
        }

    } else {
        this.bgLock.visible = true;
    }

    for (var i = 0; i < this.stars.length; i++) {
        if (i < this.levelInfo.stars && this.levelInfo.avaiable) this.stars[i].visible = true;
        else this.stars[i].visible = false;
    }
};

ButtonLevelNum.prototype.onClick = function(target) {
    this.app.playSound('sound_button_click');
    //// console.log(game.device.desktop);
    if (!game.device.desktop) game.add.tween(this.scale).to({
        x: [1.1, 1],
        y: [1.1, 1]
    }, 500, Phaser.Easing.Elastic.Out, true);
    this.onC(this);
};

ButtonLevelNum.prototype.onOver = function(target) {
    if (game.device.desktop) {
        this.app.playSound('sound_button_over');
        game.add.tween(this.scale).to({
            x: 1.1,
            y: 1.1
        }, 500, Phaser.Easing.Elastic.Out, true);
    }
}

ButtonLevelNum.prototype.onOut = function(target) {
    if (game.device.desktop) game.add.tween(this.scale).to({
        x: 1,
        y: 1
    }, 500, Phaser.Easing.Elastic.Out, true);
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var ScreenMainMenu = function() {
    BasicWindow.apply(this, arguments);
};
ScreenMainMenu.prototype = Object.create(BasicWindow.prototype);
ScreenMainMenu.prototype.constructor = ScreenMainMenu;

ScreenMainMenu.prototype.init = function(data) {
    this.parentContainer = this.app.screensContainer;
    this.name = 'screen_main_menu';

    var self = this;

    this.tweenTimelines = [];
    this.tweenAnimations = [];

    this.preloaderBg = this.app.preloaderBackground;
    this.arcOver = this.app.arcOver;
    this.bg = this.app.mainBackground;

    this.plantsBg = game.add.sprite(0, 0, 'background_plants_main_menu');
    this.add(this.plantsBg);
    this.plantsBg.anchor.setTo(0.5);
    this.plantsBg.y = 63;

    this.logo = game.add.sprite(0, 0, 'logo');
    this.add(this.logo);
    this.logo.anchor.setTo(0.5);
    this.logo.y = -110;

    this.waterBg = app.waterBackground;

    this.buttonPlay = new BasicButton(this, 'gui/button_play', function() {
        if (self.state != 'show') return;

        if (parametrs.isTutorialComplete) self.app.switchScreen('screen_level_select');
        else {
            self.app.level.startLevel(0);
            self.app.switchScreen('screen_game');
        }
    });
    this.buttonPlay.x = 0;
    this.buttonPlay.y = 125;

    this.buttonMoreGames = new BasicButton(this, 'gui/button_more_games', function() {
        if (self.state != 'show') return;

        self.app.do('on_action_more_games');
    });
    this.buttonMoreGames.x = 0;
    this.buttonMoreGames.y = 280;
    this.buttonMoreGames.alpha = 0; // 隐藏按钮

    this.buttonCredits = new BasicButton(this, 'gui/button_credits', function() {
        if (self.state != 'show') return;

        self.setCredits('show');
    });
    this.buttonCredits.x = -180;
    this.buttonCredits.y = 221;
    this.buttonCredits.alpha = 0; // 隐藏按钮

    this.buttonAudio = new ButtonAudio(this, 'gui/button_audio_on', 'gui/button_audio_off', function() {
        if (self.state != 'show') return;

        self.app.setAudioMode('toggle');
    });
    this.buttonAudio.x = 180;
    this.buttonAudio.y = 221;
    this.buttonAudio.alpha = 0; // 隐藏按钮

    this.createSponsorLogo();

    //this.elements = [this.bg, this.plantsBg, this.logo, this.waterBg, this.buttonPlay, this.buttonCredits, this.buttonAudio];
    this.elements = [];
    this.elements['this'] = this;
    //this.elements['plants_bg'] = this.plantsBg;
    this.elements['logo'] = this.logo;
    this.elements['button_play'] = this.buttonPlay;
    this.elements['button_more_games'] = this.buttonMoreGames;
    this.elements['button_credits'] = this.buttonCredits;
    this.elements['button_audio'] = this.buttonAudio;
    this.elements['sponsor_logo'] = this.sponsorLogo;

    this.initTweenAnimations();

    this.app.onSwipe.push({
        f: function(pStart, pEnd, angle) {
            if (this.state == 'show' && angle >= 90 && angle < 270) {
                if (parametrs.isTutorialComplete) this.app.switchScreen('screen_level_select');
                else {
                    this.app.level.startLevel(0);
                    this.app.switchScreen('screen_game');
                }
            }
            //else if(this.state == 'show' && (angle >= 270 || angle < 90)) this.app.switchScreen('screen_level_select')
        },
        c: this
    });

    this.panelCredits = game.add.sprite(0, 0, 'gui_panel_credits');
    mainContainer.add(this.panelCredits);
    this.panelCredits.anchor.setTo(0.5);
    this.panelCredits.visible = false;


    BasicWindow.prototype.init.apply(this, parametrs);
};

ScreenMainMenu.prototype.createSponsorLogo = function() {
    this.sponsorLogo = null;
    if (!game.cache.checkImageKey('sponsor_logo')) return;

    var logoGroup = game.add.group(mainContainer);

    var logo = game.add.sprite(0, 0, 'sponsor_logo');
    mainContainer.add(logoGroup);
    logoGroup.add(logo);

    var maxHeight = 70;

    var h = logo.height;
    var sK = maxHeight / h;

    logo.scale.x = sK;
    logo.scale.y = sK;
    logo.anchor.setTo(0.5);

    logo.sK = sK;

    this.app.addRelativeElement(logoGroup, -(logo.width / 2 + 15), -(logo.height / 2 + 15), 'right', 'bottom');

    var logoLastClickTime = Date.now();

    logo.inputEnabled = true;
    logo.input.useHandCursor = true;
    logo.events.onInputDown.add(function() {
        var time = Date.now();
        if (time - logoLastClickTime < 1000) return;
        logoLastClickTime = time;

        api.logoData.action();
    }, this);
    logo.events.onInputOver.add(function() {
        if (game.device.desktop) game.add.tween(logo.scale).to({
            x: logo.sK * 1.1,
            y: logo.sK * 1.1
        }, 500, Phaser.Easing.Elastic.Out, true);
    }, this);
    logo.events.onInputOut.add(function() {
        if (game.device.desktop) game.add.tween(logo.scale).to({
            x: logo.sK,
            y: logo.sK
        }, 500, Phaser.Easing.Elastic.Out, true);;
    }, this);

    this.sponsorLogo = logo;

    logo.visible = false;
};

ScreenMainMenu.prototype.showUI = function() {
    if (this.sponsorLogo != null) this.tweenAnimations['sponsor_logo'].gotoAndPlay(1, 'show');
};

ScreenMainMenu.prototype.hideUI = function() {
    if (this.sponsorLogo != null) this.tweenAnimations['sponsor_logo'].gotoAndPlay(1, 'hide');
};

ScreenMainMenu.prototype.initTweenAnimations = function() {
    //==========================================================================================================================================================================//
    // this.tweenTimelines['plants_bg'] = [];
    // this.tweenTimelines['plants_bg']['from_preloader'] = new TweenAnimationTimeline(4, {x:0, y:902}, Phaser.Easing.Quadratic.InOut, 
    // 																				19, {x:0, y:50}, Phaser.Easing.Quadratic.Out,
    // 																				22, {x:0, y:63});
    //==========================================================================================================================================================================//
    this.tweenTimelines['this'] = [];
    this.tweenTimelines['this']['from_preloader'] = new TweenAnimationTimeline(4, {
            y: 840
        }, Phaser.Easing.Quadratic.Out,
        19, {
            y: -12
        }, Phaser.Easing.Quadratic.InOut,
        22, {
            y: 0
        }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['this']['hide_left'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS, {
                x: 22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: -720
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['this']['from_screen_level_select'] =
        new TweenAnimationTimeline(1, {
                x: -720
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSB, {
                x: 22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut);
    //==========================================================================================================================================================================//																	   32, {scaleXY:1, angle: 0}, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['logo'] = [];
    this.tweenTimelines['logo']['from_preloader'] = new TweenAnimationTimeline(4, {
            scaleXY: 0.94,
            angle: 0
        }, Phaser.Easing.Quadratic.Out,
        19, {
            scaleXY: 1.039,
            angle: 1.2
        }, Phaser.Easing.Quadratic.InOut,
        22, {
            scaleXY: 0.978,
            angle: -3.2
        }, Phaser.Easing.Quadratic.InOut,
        25, {
            scaleXY: 1.025,
            angle: 0.95
        }, Phaser.Easing.Quadratic.InOut,
        28, {
            scaleXY: 0.99,
            angle: -0.8
        }, Phaser.Easing.Quadratic.InOut,
        32, {
            scaleXY: 1.0,
            angle: 0
        }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['logo']['hide_normal'] = new TweenAnimationTimeline(1, {
            scaleXY: 1.0,
            angle: 0
        }, Phaser.Easing.Quadratic.InOut,
        5, {
            scaleXY: 1.07,
            angle: 1.3
        }, Phaser.Easing.Quadratic.InOut,
        16, {
            scaleXY: 1.0,
            angle: 0
        }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['logo']['from_screen_level_select'] =
        new TweenAnimationTimeline(4, {
                scaleXY: 1.0,
                angle: 0
            }, Phaser.Easing.Quadratic.InOut,
            13, {
                scaleXY: 1.012,
                angle: 1.3
            }, Phaser.Easing.Quadratic.InOut,
            17, {
                scaleXY: 0.98,
                angle: -3.2
            }, Phaser.Easing.Elastic.Out,
            28, {
                scaleXY: 1.0,
                angle: 0
            });
    //==========================================================================================================================================================================//
    this.tweenTimelines['button_play'] = [];
    this.tweenTimelines['button_play']['from_preloader'] = new TweenAnimationTimeline(4, {
            scaleX: 0.7,
            scaleY: 0.7
        }, Phaser.Easing.Quadratic.InOut,
        19, {
            scaleX: 1.13,
            scaleY: 1.13
        }, Phaser.Easing.Quadratic.InOut,
        22, {
            scaleX: 0.95,
            scaleY: 0.95
        }, Phaser.Easing.Quadratic.InOut,
        25, {
            scaleX: 1.075,
            scaleY: 1.075
        }, Phaser.Easing.Quadratic.InOut,
        28, {
            scaleX: 1.0,
            scaleY: 1.0
        });
    this.tweenTimelines['button_play']['hide_normal'] =
        new TweenAnimationTimeline(
            1, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.07
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['button_play']['from_screen_level_select'] =
        new TweenAnimationTimeline(
            4, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1.058
            }, Phaser.Easing.Quadratic.InOut,
            22, {
                scaleXY: 0.95
            }, Phaser.Easing.Linear.None,
            25, {
                scaleXY: 1.0
            });
    //==========================================================================================================================================================================//
    this.tweenTimelines['button_more_games'] = [];
    this.tweenTimelines['button_more_games']['from_preloader'] = new TweenAnimationTimeline(4, {
            scaleX: 0.7,
            scaleY: 0.7
        }, Phaser.Easing.Quadratic.InOut,
        19, {
            scaleX: 1.13,
            scaleY: 1.13
        }, Phaser.Easing.Quadratic.InOut,
        22, {
            scaleX: 0.95,
            scaleY: 0.95
        }, Phaser.Easing.Quadratic.InOut,
        25, {
            scaleX: 1.075,
            scaleY: 1.075
        }, Phaser.Easing.Quadratic.InOut,
        28, {
            scaleX: 1.0,
            scaleY: 1.0
        });
    this.tweenTimelines['button_more_games']['hide_normal'] =
        new TweenAnimationTimeline(
            1, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.07
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['button_more_games']['from_screen_level_select'] =
        new TweenAnimationTimeline(
            4, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1.058
            }, Phaser.Easing.Quadratic.InOut,
            22, {
                scaleXY: 0.95
            }, Phaser.Easing.Linear.None,
            25, {
                scaleXY: 1
            });
    //==========================================================================================================================================================================//
    this.tweenTimelines['button_credits'] = [];
    this.tweenTimelines['button_credits']['from_preloader'] = new TweenAnimationTimeline(4, {
            scaleX: 0.7,
            scaleY: 0.7
        }, Phaser.Easing.Quadratic.InOut,
        19, {
            scaleX: 1.13,
            scaleY: 1.13
        }, Phaser.Easing.Quadratic.InOut,
        22, {
            scaleX: 0.95,
            scaleY: 0.95
        }, Phaser.Easing.Quadratic.InOut,
        25, {
            scaleX: 1.075,
            scaleY: 1.075
        }, Phaser.Easing.Quadratic.InOut,
        28, {
            scaleX: 1.0,
            scaleY: 1.0
        });
    this.tweenTimelines['button_credits']['hide_normal'] =
        new TweenAnimationTimeline(
            1, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.07
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['button_credits']['from_screen_level_select'] =
        new TweenAnimationTimeline(
            4, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1.058
            }, Phaser.Easing.Quadratic.InOut,
            22, {
                scaleXY: 0.95
            }, Phaser.Easing.Linear.None,
            25, {
                scaleXY: 1
            });
    //==========================================================================================================================================================================//
    this.tweenTimelines['button_audio'] = [];
    this.tweenTimelines['button_audio']['from_preloader'] = new TweenAnimationTimeline(4, {
            scaleX: 0.7,
            scaleY: 0.7
        }, Phaser.Easing.Quadratic.InOut,
        19, {
            scaleX: 1.13,
            scaleY: 1.13
        }, Phaser.Easing.Quadratic.InOut,
        22, {
            scaleX: 0.95,
            scaleY: 0.95
        }, Phaser.Easing.Quadratic.InOut,
        25, {
            scaleX: 1.075,
            scaleY: 1.075
        }, Phaser.Easing.Quadratic.InOut,
        28, {
            scaleX: 1.0,
            scaleY: 1.0
        });
    this.tweenTimelines['button_audio']['hide_normal'] =
        new TweenAnimationTimeline(
            1, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.07
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['button_audio']['from_screen_level_select'] =
        new TweenAnimationTimeline(
            4, {
                scaleXY: 1
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 1.058
            }, Phaser.Easing.Quadratic.InOut,
            22, {
                scaleXY: 0.95
            }, Phaser.Easing.Linear.None,
            25, {
                scaleXY: 1
            });
    //==========================================================================================================================================================================//
    if (this.sponsorLogo != null) {
        this.tweenTimelines['sponsor_logo'] = [];
        this.tweenTimelines['sponsor_logo']['show'] =
            new TweenAnimationTimeline(1, {
                    x: 83,
                    y: 98,
                    scaleXY: this.sponsorLogo.sK
                }, Phaser.Easing.Quadratic.InOut,
                8, {
                    x: 83,
                    y: 98,
                    scaleXY: this.sponsorLogo.sK
                }, Phaser.Easing.Quadratic.InOut,
                16, {
                    x: -6,
                    y: -9,
                    scaleXY: this.sponsorLogo.sK * 1.1
                }, Phaser.Easing.Quadratic.Out,
                19, {
                    x: 3,
                    y: 0,
                    scaleXY: this.sponsorLogo.sK * 0.94
                }, Phaser.Easing.Quadratic.Out,
                22, {
                    x: 0,
                    y: 0,
                    scaleXY: this.sponsorLogo.sK * 1.064
                }, Phaser.Easing.Quadratic.Out,
                25, {
                    x: 0,
                    y: 0,
                    scaleXY: this.sponsorLogo.sK
                });
        this.tweenTimelines['sponsor_logo']['hide'] =
            new TweenAnimationTimeline(1, {
                    x: 0,
                    y: 0,
                    scaleXY: this.sponsorLogo.sK
                }, Phaser.Easing.Quadratic.InOut,
                4, {
                    x: -6,
                    y: -9,
                    scaleXY: this.sponsorLogo.sK * 1.1
                }, Phaser.Easing.Quadratic.InOut,
                12, {
                    x: 83,
                    y: 98,
                    scaleXY: this.sponsorLogo.sK
                });
    }
    //==========================================================================================================================================================================//
    for (var key in this.elements) {
        var object = this.elements[key];
        this.tweenAnimations[key] = new TweenAnimation(object, this.tweenTimelines[key]);
    }

    //this.tweenAnimations['logo'].gotoAndPlay(1, 'from_preloader');
};

ScreenMainMenu.prototype.setCredits = function(action) {
    var self = this;

    if (action == 'show' && this.state == 'show') {
        this.state = 'go_show_credits';

        this.panelCredits.visible = true;
        this.panelCredits.inputEnabled = true;
        this.panelCredits.y = 800;
        Util.tweenTo(this.panelCredits, 9 / 30 * 1000, {
            y: 288
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            Util.tweenTo(self.panelCredits, 4 / 30 * 1000, {
                y: 300
            }, 0, Phaser.Easing.Quadratic.Out, function() {
                self.state = 'show_credits';
            });
        });
    }

    if (action == 'hide' && this.state == 'show_credits') {
        this.state = 'go_hide_credits';

        Util.tweenTo(this.panelCredits, 4 / 30 * 1000, {
            y: 288
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            Util.tweenTo(self.panelCredits, 9 / 30 * 1000, {
                y: 800
            }, 0, Phaser.Easing.Quadratic.Out, function() {
                self.state = 'show';

                self.panelCredits.visible = true;
                self.panelCredits.inputEnabled = true;
            });
        });
    }
};

ScreenMainMenu.prototype.goShow = function(type, onC) {
    BasicWindow.prototype.goShow.apply(this, parametrs);


    var self = this;
    if (type == 'from_preloader') {
        this.bg.y = 720;
        Util.tweenTo(this.bg, 18 / 30 * 1000, {
            y: 0
        }, 0, Phaser.Easing.Quadratic.Out);

        this.preloaderBg.y = 0;
        Util.tweenTo(this.preloaderBg, 18 / 30 * 1000, {
            y: -980
        }, 0, Phaser.Easing.Quadratic.Out);

        this.arcOver.y = 568;
        Util.tweenTo(this.arcOver, 15 / 30 * 1000, {
            y: -380
        }, 0, Phaser.Easing.Quadratic.Out);

        this.tweenAnimations['this'].gotoAndPlay(1, 'from_preloader');
        this.tweenAnimations['logo'].gotoAndPlay(1, 'from_preloader');
        this.tweenAnimations['button_play'].gotoAndPlay(1, 'from_preloader');
        this.tweenAnimations['button_more_games'].gotoAndPlay(1, 'from_preloader');
        this.tweenAnimations['button_credits'].gotoAndPlay(1, 'from_preloader');
        this.tweenAnimations['button_audio'].gotoAndPlay(1, 'from_preloader');

        this.app.waterTweenAnimation.gotoAndPlay(1, 'from_preloader');

        Util.setTimer(function() {
            self.showUI();
        }, 15 / 30 * 1000);

        Util.setTimer(function() {
            self.preloaderBg.destroy();

            self.show();
        }, 40 / 30 * 1000);
    }
    if (type == 'from_screen_level_select' || type == 'from_screen_game') {
        Util.setTimer(function() {
            self.tweenAnimations['this'].gotoAndPlay(1, 'from_screen_level_select');
        }, parametrs.timeDelayShowScreen);

        //Util.setTimer(function()
        //{
        self.tweenAnimations['logo'].gotoAndPlay(1, 'from_screen_level_select');
        self.tweenAnimations['button_play'].gotoAndPlay(1, 'from_screen_level_select');
        this.tweenAnimations['button_more_games'].gotoAndPlay(1, 'from_screen_level_select');
        self.tweenAnimations['button_credits'].gotoAndPlay(1, 'from_screen_level_select');
        self.tweenAnimations['button_audio'].gotoAndPlay(1, 'from_screen_level_select');
        //}, 2/30*1000);

        this.showUI();

        this.app.waterTweenAnimation.gotoAndPlay(1, 'flurry');

        Util.setTimer(function() {
            self.show();
        }, 30 / 30 * 1000);
    }
};

ScreenMainMenu.prototype.goHide = function(type, onC) {
    BasicWindow.prototype.goHide.apply(this, parametrs);


    var self = this;

    if (type == 'to_screen_level_select' || type == 'to_screen_game') {
        this.tweenAnimations['this'].gotoAndPlay(1, 'hide_left');
        this.tweenAnimations['logo'].gotoAndPlay(1, 'hide_normal');
        this.tweenAnimations['button_play'].gotoAndPlay(1, 'hide_normal');
        this.tweenAnimations['button_more_games'].gotoAndPlay(1, 'hide_normal');
        this.tweenAnimations['button_credits'].gotoAndPlay(1, 'hide_normal');
        this.tweenAnimations['button_audio'].gotoAndPlay(1, 'hide_normal');

        this.hideUI();

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }
}

ScreenMainMenu.prototype.show = function(type) {
    BasicWindow.prototype.show.apply(this, parametrs);
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var ScreenLevelSelect = function() {
    BasicWindow.apply(this, arguments);
};
ScreenLevelSelect.prototype = Object.create(BasicWindow.prototype);
ScreenLevelSelect.prototype.constructor = ScreenLevelSelect;

ScreenLevelSelect.prototype.init = function(data) {
    var self = this;

    this.parentContainer = this.app.screensContainer;
    this.name = 'screen_level_select';

    this.initButtosLevelNum();

    this.buttonBackGroup = game.add.group(this.app.waterContainer);
    this.buttonBack = new BasicButton(this.buttonBackGroup, 'gui/button_back', function() {
        self.app.switchScreen('screen_main_menu');
    });
    this.app.addRelativeElement(this.buttonBackGroup, 275, -140, 'left', 'center');

    this.buttonArrowsRelativeGroup = game.add.group(this.app.waterContainer);
    this.buttonArrowsGroup = game.add.group(this.buttonArrowsRelativeGroup);
    this.app.addRelativeElement(this.buttonArrowsRelativeGroup, -250 + 60, 60, 'right', 'center');
    this.buttonArrowRight = new BasicButton(this.buttonArrowsGroup, 'gui/button_arrow', function() {
        self.leafLevelsPage('right');
    });
    this.buttonArrowRight.x = -60;
    this.buttonArrowRight.y = -200;
    this.buttonArrowLeft = new BasicButton(this.buttonArrowsGroup, 'gui/button_arrow_left', function() {
        self.leafLevelsPage('left');
    });
    this.buttonArrowLeft.x = +60;
    this.buttonArrowLeft.y = +200;

    this.elements = [];
    this.elements['this'] = this;
    this.elements['button_arrows'] = this.buttonArrowsGroup;
    this.elements['button_back'] = this.buttonBack;
    this.initTweenAnimations();

    this.app.onSwipe.push({
        f: function(pStart, pEnd, angle) {
            if (this.state == 'show' && angle >= 90 && angle < 270) this.leafLevelsPage((this.levelsPage == 1) ? 'right' : 'left');
            else if (this.state == 'show' && (angle >= 270 || angle < 90)) this.app.switchScreen('screen_main_menu')
        },
        c: this
    });


    BasicWindow.prototype.init.apply(this, parametrs);
};

ScreenLevelSelect.prototype.initButtosLevelNum = function() {
    var self = this;

    this.pagesContainer = game.add.group(this);

    this.plantsBg1 = game.add.sprite(0, 480, 'background_plants_level_select');
    this.pagesContainer.add(this.plantsBg1);
    this.plantsBg1.anchor.setTo(0.5, 1);

    this.plantsBg2 = game.add.sprite(-700, 480, 'background_plants_level_select');
    this.pagesContainer.add(this.plantsBg2);
    this.plantsBg2.anchor.setTo(0.5, 1);
    this.plantsBg2.visible = false;

    // this.buttonsLevelNumContainer = game.add.group(this);
    // this.buttonsLevelNumContainer.y = -70;

    this.buttonsLevelNum = [];

    this.levelsPage = 1;

    for (var i = 1; i <= 40; i++) {
        var page = ~~(i / 21);
        var j = i - 1 - page * 20;
        var line = ~~((j) / 5);
        var button = new ButtonLevelNum(this.pagesContainer, i, onButtonLevelNumClick);
        button.x = -204 + 102 * (j - line * 5) - 700 * page;
        button.y = -223 + 102 * line;
        if (i > 20) button.visible = false;

        this.buttonsLevelNum.push(button);
    }

    function onButtonLevelNumClick(button) {
        if (self.state == 'show' && button.levelInfo.avaiable) {
            self.app.level.startLevel(button.levelInfo.num);
            self.app.switchScreen('screen_game');
        }
    };
};

ScreenLevelSelect.prototype.initTweenAnimations = function() {
    this.tweenTimelines = [];
    this.tweenAnimations = [];

    this.tweenTimelines['this'] = [];
    this.tweenTimelines['this']['to_screen_main_menu'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS, {
                x: -22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: 720
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['this']['from_screen_main_menu'] =
        new TweenAnimationTimeline(1, {
                x: 720
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSB, {
                x: -22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['this']['to_screen_game'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS, {
                x: 22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: -720
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['this']['from_screen_game'] =
        new TweenAnimationTimeline(1, {
                x: -720
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSB, {
                x: 22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut);

    this.tweenTimelines['button_back'] = [];
    this.tweenTimelines['button_back']['show'] =
        new TweenAnimationTimeline(1, {
                x: -468,
                y: 521,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            8, {
                x: -468,
                y: 521,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                x: -179,
                y: 414,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.Out,
            19, {
                x: -188,
                y: 423,
                scaleXY: 0.94
            }, Phaser.Easing.Quadratic.Out,
            22, {
                x: -185,
                y: 423,
                scaleXY: 1.064
            }, Phaser.Easing.Quadratic.Out,
            25, {
                x: -185,
                y: 423,
                scaleXY: 1.0
            });
    this.tweenTimelines['button_back']['hide'] =
        new TweenAnimationTimeline(1, {
                x: -185,
                y: 423,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                x: -179,
                y: 414,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            12, {
                x: -468,
                y: 521,
                scaleXY: 1.0
            });

    this.tweenTimelines['button_arrows'] = [];
    this.tweenTimelines['button_arrows']['show'] =
        new TweenAnimationTimeline(1, {
                x: 468,
                y: 521,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            8, {
                x: 468,
                y: 521,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                x: 179,
                y: 414,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.Out,
            19, {
                x: 188,
                y: 423,
                scaleXY: 0.94
            }, Phaser.Easing.Quadratic.Out,
            22, {
                x: 185,
                y: 423,
                scaleXY: 1.064
            }, Phaser.Easing.Quadratic.Out,
            25, {
                x: 185,
                y: 423,
                scaleXY: 1.0
            });
    this.tweenTimelines['button_arrows']['hide'] =
        new TweenAnimationTimeline(1, {
                x: 185,
                y: 423,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                x: 179,
                y: 414,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            12, {
                x: 268,
                y: 521,
                scaleXY: 1.0
            });

    for (var key in this.elements) {
        var object = this.elements[key];
        this.tweenAnimations[key] = new TweenAnimation(object, this.tweenTimelines[key]);
    }
};

ScreenLevelSelect.prototype.leafLevelsPage = function(dir) {
    if (this.state != 'show') return;

    var self = this;

    this.state = 'leaf';

    var dirS = (dir == 'right') ? 1 : -1;

    this.plantsBg1.visible = true;
    this.plantsBg2.visible = true;
    for (var i = 0; i < self.buttonsLevelNum.length; i++) self.buttonsLevelNum[i].visible = true;
    Util.tweenTo(this.pagesContainer, parametrs.fSSS / 30 * 1000, {
        x: -22 * dirS + ''
    }, 0, Phaser.Easing.Quadratic.InOut, function() {
        Util.tweenTo(self.pagesContainer, 6 / 30 * 1000, {
            x: (700 + 12 + 22) * dirS + ''
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            self.levelsPage += 1 * dirS;
            for (var i = 0; i < self.buttonsLevelNum.length; i++) {
                if (self.levelsPage == 2 && i >= 0 && i <= 19) self.buttonsLevelNum[i].visible = false;
                if (self.levelsPage == 1 && i >= 20 && i <= 39) self.buttonsLevelNum[i].visible = false;
            }
            if (self.levelsPage == 1) self.plantsBg2.visible = false;
            if (self.levelsPage == 2) self.plantsBg1.visible = false;

            for (var i = 0; i < self.buttonsLevelNum.length; i++)
                if (self.buttonsLevelNum[i].visible) self.buttonsLevelNum[i].tweenAnimation.gotoAndPlay(1, 'anim_show');
            Util.tweenTo(self.pagesContainer, 6 / 30 * 1000, {
                x: -12 * dirS + ''
            }, 0, Phaser.Easing.Quadratic.InOut, function() {
                self.state = 'show';
            });
        });
    });

    this.app.waterTweenAnimation.gotoAndPlay(1, 'flurry');

    var tween = Util.tweenTo(this.buttonArrowsGroup, 4 / 30 * 1000, {
        angle: (-10 * dirS) + ''
    }, 0, Phaser.Easing.Quadratic.InOut, function() {
        tween = Util.tweenTo(self.buttonArrowsGroup, 11 / 30 * 1000, {
            angle: (195 * dirS) + ''
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            tween = Util.tweenTo(self.buttonArrowsGroup, 4 / 30 * 1000, {
                angle: (-5 * dirS) + ''
            }, 0, Phaser.Easing.Quadratic.InOut);
            tween.onUpdateCallback(onArrowUpdate, self);
        });
        tween.onUpdateCallback(onArrowUpdate, self);
    });
    tween.onUpdateCallback(onArrowUpdate, this);

    function onArrowUpdate() {
        this.buttonArrowRight.angle = -this.buttonArrowsGroup.angle;
        this.buttonArrowLeft.angle = -this.buttonArrowsGroup.angle;
    };
};

ScreenLevelSelect.prototype.goShow = function(type, onC) {
    BasicWindow.prototype.goShow.apply(this, parametrs);


    var self = this;
    if (type == 'from_screen_main_menu') {
        this.x = 720;
        Util.setTimer(function() {
            self.tweenAnimations['this'].gotoAndPlay(1, 'from_screen_main_menu');
        }, parametrs.timeDelayShowScreen);

        Util.setTimer(function() {
            for (var i = 0; i < self.buttonsLevelNum.length; i++)
                if (self.buttonsLevelNum[i].visible) self.buttonsLevelNum[i].tweenAnimation.gotoAndPlay(1, 'anim_show');
        }, parametrs.timeDelayShowScreen + parametrs.fSSB / 30 * 1000);

        this.tweenAnimations['button_back'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_arrows'].gotoAndPlay(1, 'show');

        this.app.waterTweenAnimation.gotoAndPlay(1, 'flurry');

        Util.setTimer(function() {
            self.show();
        }, 30 / 30 * 1000);
    }

    if (type == 'from_screen_game') {
        this.x = -720;

        Util.setTimer(function() {
            self.tweenAnimations['this'].gotoAndPlay(1, 'from_screen_game');
        }, parametrs.timeDelayShowScreen);

        Util.setTimer(function() {
            for (var i = 0; i < self.buttonsLevelNum.length; i++)
                if (self.buttonsLevelNum[i].visible) self.buttonsLevelNum[i].tweenAnimation.gotoAndPlay(1, 'anim_show');
        }, parametrs.timeDelayShowScreen + parametrs.fSSB / 30 * 1000);

        this.tweenAnimations['button_back'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_arrows'].gotoAndPlay(1, 'show');

        this.app.waterTweenAnimation.gotoAndPlay(1, 'flurry');

        Util.setTimer(function() {
            self.show();
        }, 30 / 30 * 1000);
    }

    for (var i = 0; i < this.buttonsLevelNum.length; i++) this.buttonsLevelNum[i].updateVisible();

    this.buttonBackGroup.visible = true;
    this.buttonArrowsGroup.visible = true;
};

ScreenLevelSelect.prototype.goHide = function(type, onC) {
    BasicWindow.prototype.goHide.apply(this, parametrs);


    var self = this;
    if (type == 'to_screen_main_menu') {
        this.x = 0;
        this.tweenAnimations['this'].gotoAndPlay(1, 'to_screen_main_menu');
        this.tweenAnimations['button_back'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_arrows'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }
    if (type == 'to_screen_game') {
        this.x = 0;
        Util.tweenTo(this, 4 / 30 * 1000, {
            x: 22
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            Util.tweenTo(self, 13 / 30 * 1000, {
                x: -720
            }, 0, Phaser.Easing.Quadratic.InOut);
        });

        this.tweenAnimations['button_back'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_arrows'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }
}

ScreenLevelSelect.prototype.show = function(type) {
    BasicWindow.prototype.show.apply(this, parametrs);
}

ScreenLevelSelect.prototype.hide = function(type) {
    BasicWindow.prototype.hide.apply(this, parametrs);


    this.buttonBackGroup.visible = false;
    this.buttonArrowsGroup.visible = false;
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var ScreenGame = function() {
    BasicWindow.apply(this, arguments);
};
ScreenGame.prototype = Object.create(BasicWindow.prototype);
ScreenGame.prototype.constructor = ScreenGame;

ScreenGame.prototype.init = function(data) {
    var self = this;

    this.parentContainer = this.app.screensContainer;
    this.name = 'screen_game';

    this.level = new Level(this);
    this.app.level = this.level;

    this.buttonsTopGroup = game.add.group(mainContainer);
    this.app.addRelativeElement(this.buttonsTopGroup, -40 - 36, 40, 'right', 'top');

    this.buttonPause = new BasicButton(this.buttonsTopGroup, 'gui/button_pause', function() {
        if (self.state != 'show' || !self.level.isAllQuietly()) return;
        self.app.getWindow('window_pause').goShow('normal');
    });
    this.buttonPause.x = 36;

    this.buttonReplay = new BasicButton(this.buttonsTopGroup, 'gui/button_replay', function() {
        if (self.state != 'show' || !self.level.isAllQuietly() || self.app.isPause) return;
        self.level.restartLevel();
    });
    this.buttonReplay.x = -36;

    this.buttonUndoGroup = game.add.group(mainContainer);
    this.buttonUndo = new BasicButton(this.buttonUndoGroup, 'gui/button_undo', function() {
        if (self.state != 'show' || !self.level.isAllQuietly() || self.app.isPause) return;
        self.level.undoStep();
    });
    this.app.addRelativeElement(this.buttonUndoGroup, -115, 40, 'right', 'top');

    this.stepsGroup = game.add.group(mainContainer);
    this.app.addRelativeElement(this.stepsGroup, 65, 30, 'left', 'top');

    this.initSteps();

    this.elements = [];
    this.elements['this'] = this;
    this.elements['button_pause'] = this.buttonPause;
    this.elements['button_replay'] = this.buttonReplay;
    this.elements['button_undo'] = this.buttonUndo;
    this.elements['group_numbers'] = this.steps.elementsGroup;
    this.initTweenAnimations();

    this.initTutorial();


    BasicWindow.prototype.init.apply(this, parametrs);
};

ScreenGame.prototype.initSteps = function() {
    var steps = new Object();

    steps.elementsGroup = game.add.group(this.stepsGroup);
    steps.numbersGroup = game.add.group(steps.elementsGroup);

    steps.number1 = game.add.sprite(0, 0, 'gui_numbers_button_level_num_number_0001');
    steps.numbersGroup.add(steps.number1);
    var anim = Util.addAnimation(steps.number1, {
        key: 'anim',
        name: 'gui/numbers/button_level_num_number_',
        n: 10,
        isCurrent: true
    });
    steps.number1.pivot.x = 24 / 2;
    steps.number1.pivot.y = 33 / 2;
    steps.number2 = game.add.sprite(0, 0, 'gui_numbers_button_level_num_number_0001');
    steps.numbersGroup.add(steps.number2);
    var anim = Util.addAnimation(steps.number2, {
        key: 'anim',
        name: 'gui/numbers/button_level_num_number_',
        n: 10,
        isCurrent: true
    });
    steps.number2.pivot.x = 24 / 2;
    steps.number2.pivot.y = 33 / 2;

    steps.numbersGroup.x = -35;

    steps.setN = function(n) {
        steps.number2.visible = false;
        if (n < 10) {
            steps.number1.animations.currentAnim.frame = n;
            steps.number1.x = 0;
            //steps.numbersGroup.x = 0;
        } else {
            steps.number2.visible = true;

            var s = n + "";
            steps.number1.animations.currentAnim.frame = Number(s.charAt(0));
            steps.number2.animations.currentAnim.frame = Number(s.charAt(1));
            steps.number1.x = -12;
            steps.number2.x = 12;
            //steps.numbersGroup.x = 12;
        }

        steps.n = n;
    };

    steps.setNAnim = function(n) {
        steps.setN(n);
        Util.tweenTo(steps.numbersGroup.scale, 4 / 30 * 1000, {
            x: 1.3,
            y: 1.3
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            Util.tweenTo(steps.numbersGroup.scale, 4 / 30 * 1000, {
                x: 1.0,
                y: 1.0
            }, 0, Phaser.Easing.Quadratic.InOut);
        });
    };

    steps.starsX = [-40 + 36 + 15, -24 + 36 + 15, -6 + 36 + 15];
    steps.stars = [];
    for (var i = 0; i < 3; i++) {
        var star = game.add.sprite(steps.starsX[i], 0, 'gui_steps_star');
        steps.elementsGroup.add(star);
        star.anchor.setTo(0.5);
        steps.stars.push(star);
    }

    steps.setStarsCount = function(n) {
        steps.starsCount = n;

        for (var i = 0; i < 3; i++) {
            var star = steps.stars[i];
            if (i < steps.starsCount) {
                star.visible = true;
                star.x = steps.starsX[i];
                star.y = 0;
                star.scale.x = star.scale.y = 1;
                star.angle = 0;
            } else star.visible = false;
        }
    };

    steps.removeStarAnim = function() {
        if (steps.starsCount > 0) steps.starsCount--;
        var star = steps.stars[steps.starsCount];
        Util.tweenTo(star, 10 / 30 * 1000, {
            x: '+62',
            y: '-70',
            scaleXY: 1.6,
            angle: '+120'
        }, 0, Phaser.Easing.Quadratic.InOut);
    };

    steps.reset = function() {
        steps.setStarsCount(3);
        steps.setNAnim(0);
    };

    steps.setN(0);

    this.steps = steps;
};

ScreenGame.prototype.initTweenAnimations = function() {
    this.tweenTimelines = [];
    this.tweenAnimations = [];

    this.tweenTimelines['this'] = [];
    this.tweenTimelines['this']['to_screen_level_select'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS, {
                x: -22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: 720
            }, Phaser.Easing.Quadratic.InOut);
    this.tweenTimelines['this']['from_screen_level_select'] =
        new TweenAnimationTimeline(1, {
                x: 720
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSB, {
                x: -22
            }, Phaser.Easing.Quadratic.InOut,
            parametrs.fSSS + parametrs.fSSB, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut);

    this.tweenTimelines['button_undo'] = [];
    this.tweenTimelines['button_undo']['show'] =
        new TweenAnimationTimeline(1, {
                x: -113,
                y: -77,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            17 - 8, {
                x: -119,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.Out,
            20 - 8, {
                x: -113,
                y: 0,
                scaleXY: 0.9
            }, Phaser.Easing.Quadratic.Out,
            23 - 8, {
                x: -110,
                y: 0,
                scaleXY: 1.06
            }, Phaser.Easing.Quadratic.Out,
            25 - 8, {
                x: -110,
                y: 0,
                scaleXY: 1.0
            });
    this.tweenTimelines['button_undo']['hide'] =
        new TweenAnimationTimeline(1, {
                x: -110,
                y: 0,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                x: -119,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            12, {
                x: -113,
                y: -77,
                scaleXY: 1.0
            });

    this.tweenTimelines['button_replay'] = [];
    this.tweenTimelines['button_replay']['show'] =
        new TweenAnimationTimeline(1, {
                x: -36 + 38,
                y: -77,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            17 - 8, {
                x: -36 - 4,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            20 - 8, {
                x: -36 + 2,
                y: 0,
                scaleXY: 0.9
            }, Phaser.Easing.Quadratic.Out,
            23 - 8, {
                x: -36,
                y: 0,
                scaleXY: 1.06
            }, Phaser.Easing.Quadratic.Out,
            25 - 8, {
                x: -36,
                y: 0,
                scaleXY: 1.0
            });
    this.tweenTimelines['button_replay']['hide'] =
        new TweenAnimationTimeline(1, {
                x: -36,
                y: 0,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                x: -36 - 4,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            12, {
                x: -36 + 38,
                y: -77,
                scaleXY: 1.0
            });

    this.tweenTimelines['button_pause'] = [];
    this.tweenTimelines['button_pause']['show'] =
        new TweenAnimationTimeline(1, {
                x: 36 + 38,
                y: -77,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            17 - 8, {
                x: 36 - 4,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            20 - 8, {
                x: 36 + 2,
                y: 0,
                scaleXY: 0.9
            }, Phaser.Easing.Quadratic.Out,
            23 - 8, {
                x: 36,
                y: 0,
                scaleXY: 1.06
            }, Phaser.Easing.Quadratic.Out,
            25 - 8, {
                x: 36,
                y: 0,
                scaleXY: 1.0
            });
    this.tweenTimelines['button_pause']['hide'] =
        new TweenAnimationTimeline(1, {
                x: 36,
                y: 0,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                x: 36 - 4,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            12, {
                x: 36 + 38,
                y: -77,
                scaleXY: 1.0
            });

    this.tweenTimelines['group_numbers'] = [];
    this.tweenTimelines['group_numbers']['show'] =
        new TweenAnimationTimeline(1, {
                x: 0 - 38,
                y: -77,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            17 - 8, {
                x: 0 + 4,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            20 - 8, {
                x: 0 - 2,
                y: 0,
                scaleXY: 0.9
            }, Phaser.Easing.Quadratic.Out,
            23 - 8, {
                x: 0,
                y: 0,
                scaleXY: 1.06
            }, Phaser.Easing.Quadratic.Out,
            25 - 8, {
                x: 0,
                y: 0,
                scaleXY: 1.0
            });
    this.tweenTimelines['group_numbers']['hide'] =
        new TweenAnimationTimeline(1, {
                x: 0,
                y: 0,
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                x: 0 + 4,
                y: 6,
                scaleXY: 1.1
            }, Phaser.Easing.Quadratic.InOut,
            12, {
                x: 0 - 38,
                y: -77,
                scaleXY: 1.0
            });

    for (var key in this.elements) {
        var object = this.elements[key];
        this.tweenAnimations[key] = new TweenAnimation(object, this.tweenTimelines[key]);
    }
};

ScreenGame.prototype.createAnimHandSwipe = function() {
    var swipe = new Object();

    swipe.root = game.add.group();
    swipe.tween = null;
    swipe.isPlay = false;
    swipe.dir = 'none';

    var frames;

    swipe.spriteTail = game.add.sprite(0, 0, 'hand_swipe_tail_0001');
    swipe.root.add(swipe.spriteTail);
    var tailFrameKeys = generateSpriteFrameKeys('hand_swipe_tail_', 1, 15, '', 4);
    SpriteLoader.initAnimations(swipe.spriteTail);
    swipe.animTail = new SpriteAnimation(swipe.spriteTail, 'anim', tailFrameKeys, 30, false);
    swipe.animTail.frame = 0;

    swipe.spriteHand = game.add.sprite(0, 0, 'tutorial_hand_0001');
    swipe.root.add(swipe.spriteHand);
    SpriteLoader.initAnimations(swipe.spriteHand);
    var handEndFrameKeys = generateSpriteFrameKeys('tutorial_hand_', 8, 20, '', 4);
    swipe.animSwipeEnd = new SpriteAnimation(swipe.spriteHand, 'end', handEndFrameKeys, 30, false);
    var handStartFrameKeys = generateSpriteFrameKeys('tutorial_hand_', 1, 8, '', 4);
    swipe.animSwipeStart = new SpriteAnimation(swipe.spriteHand, 'start', handStartFrameKeys, 30, false);
    swipe.animSwipeStart.frame = 0;

    swipe.root.alpha = 0;
    // 缩小到 2/3
    swipe.root.scale.setTo(0.67, 0.67);

    swipe.params = [];
    swipe.params['hand_start_point'] = [];
    swipe.params['hand_start_point']['up_left'] = new Phaser.Point(0, 0);
    swipe.params['hand_start_point']['down_right'] = new Phaser.Point(-305, -160);
    swipe.params['hand_start_point']['right'] = new Phaser.Point(-305, -160);

    swipe.params['hand_pre_point'] = [];
    swipe.params['hand_pre_point']['up_left'] = new Phaser.Point(-10, -12);
    swipe.params['hand_pre_point']['down_right'] = new Phaser.Point(-300, -170);
    swipe.params['hand_pre_point']['right'] = new Phaser.Point(-300, -170);

    swipe.params['hand_end_point'] = [];
    swipe.params['hand_end_point']['up_left'] = new Phaser.Point(-300, -170);
    swipe.params['hand_end_point']['down_right'] = new Phaser.Point(-10, -12);
    swipe.params['hand_end_point']['right'] = new Phaser.Point(150, -170);

    swipe.params['hand_post_point'] = [];
    swipe.params['hand_post_point']['up_left'] = new Phaser.Point(-305, -160);
    swipe.params['hand_post_point']['down_right'] = new Phaser.Point(0, 0);
    swipe.params['hand_post_point']['right'] = new Phaser.Point(155, -158);

    swipe.params['tail_point'] = [];
    swipe.params['tail_point']['up_left'] = new Phaser.Point(-350, -150);
    swipe.params['tail_point']['down_right'] = new Phaser.Point(170, 110);
    swipe.params['tail_point']['right'] = new Phaser.Point(250, -130);

    swipe.params['tail_angle'] = [];
    swipe.params['tail_angle']['up_left'] = -60;
    swipe.params['tail_angle']['down_right'] = 120;
    swipe.params['tail_angle']['right'] = 90;

    swipe.animSwipeStart.onComplete.add(function() {
        if (swipe.isPlay) {
            swipe.spriteTail.alpha = 1;
            swipe.animTail.frame = 1;
            swipe.animTail.play();

            swipe.spriteTail.angle = swipe.params['tail_angle'][swipe.dir];
            swipe.spriteTail.x = swipe.params['tail_point'][swipe.dir].x;
            swipe.spriteTail.y = swipe.params['tail_point'][swipe.dir].y;

            swipe.tween = Util.tweenTo(swipe.spriteHand, 10 / 30 * 1000, {
                x: swipe.params['hand_end_point'][swipe.dir].x,
                y: swipe.params['hand_end_point'][swipe.dir].y
            }, 0, Phaser.Easing.Cubic.Out, function() {
                if (swipe.isPlay) {
                    swipe.animSwipeEnd.frame = 1;
                    swipe.animSwipeEnd.play();
                }
            });
        }
    });

    swipe.animSwipeEnd.onComplete.add(function() {
        if (swipe.isPlay) {
            swipe.tween = Util.tweenTo(swipe.spriteHand, 13 / 30 * 1000, {
                x: swipe.params['hand_post_point'][swipe.dir].x,
                y: swipe.params['hand_post_point'][swipe.dir].y
            }, 0, Phaser.Easing.Cubic.Out, function() {
                if (swipe.isPlay) {
                    swipe.tween = Util.tweenTo(swipe.root, 10 / 30 * 1000, {
                        alpha: 0
                    }, 0, Phaser.Easing.Cubic.Out, function() {
                        if (swipe.isPlay) swipe.play(swipe.dir, swipe.root.x, swipe.root.y);
                    });
                }
            });
        }
    });

    swipe.play = function(dir, x, y) {
        if (swipe.isPlay) swipe.stop();

        swipe.isPlay = true;
        swipe.dir = dir;

        swipe.root.x = x;
        swipe.root.y = y;

        swipe.spriteTail.alpha = 0;

        swipe.root.alpha = 0;

        swipe.spriteHand.x = swipe.params['hand_start_point'][swipe.dir].x;
        swipe.spriteHand.y = swipe.params['hand_start_point'][swipe.dir].y;

        swipe.tween = Util.tweenTo(swipe.root, 10 / 30 * 1000, {
            alpha: 1
        }, 0, Phaser.Easing.Cubic.Out, function() {
            if (swipe.isPlay) {
                swipe.tween = Util.tweenTo(swipe.spriteHand, 10 / 30 * 1000, {
                    x: swipe.params['hand_pre_point'][swipe.dir].x,
                    y: swipe.params['hand_pre_point'][swipe.dir].y
                }, 0, Phaser.Easing.Cubic.InOut, function() {
                    if (swipe.isPlay) swipe.animSwipeStart.play();
                });
            }
        });
    };

    swipe.stop = function() {
        if (swipe.isPlay) {
            swipe.isPlay = false;
            swipe.spriteHand.x = 0;
            swipe.spriteHand.y = 0;
            swipe.root.alpha = 0;

            if (swipe.tween != null) {
                swipe.tween.stop();
                swipe.tween.onComplete.removeAll();
                swipe.tween = null;
            }

            swipe.animSwipeEnd.frame = 1;
            swipe.animSwipeEnd.stop();

            swipe.animSwipeStart.frame = 1;
            swipe.animSwipeStart.play();
            swipe.animSwipeStart.stop();

            swipe.animTail.frame = 1;
            swipe.animTail.stop();
            swipe.spriteTail.alpha = 0;
        }
    };

    swipe.show = function(isAnim) {
        if (isAnim) Util.tweenTo(swipe.root, 10 / 30 * 1000, {
            alpha: 1
        }, 0, Phaser.Easing.Cubic.Out);
        else swipe.root.alpha = 1;
    };

    swipe.hide = function(isAnim) {
        if (isAnim) Util.tweenTo(swipe.root, 10 / 30 * 1000, {
            alpha: 0
        }, 0, Phaser.Easing.Cubic.Out, function() {
            swipe.stop();
        });
        else {
            swipe.root.alpha = 0;
            swipe.stop();
        }
    };

    return swipe;
};

ScreenGame.prototype.initTutorial = function() {
    var self = this;

    var tutorial = new Object();
    tutorial.isTutorial = false;

    var arrowLine = game.add.sprite(400 - 105, 315 + 100, 'tutorial_arrow_line');
    this.app.level.field.add(arrowLine);
    arrowLine.anchor.setTo(0.5);
    arrowLine.visible = false;
    tutorial.arrowLine = arrowLine;

    var groupArrowsControl = game.add.group(this.app.level.field);
    groupArrowsControl.x = 180;
    groupArrowsControl.y = 510;
    groupArrowsControl.visible = false;
    tutorial.groupArrowsControl = groupArrowsControl;
    var arrowsControlData = [{
        name: 'up',
        x: 0,
        y: -25
    }, {
        name: 'right',
        x: 50,
        y: 25
    }, {
        name: 'down',
        x: 0,
        y: 25
    }, {
        name: 'left',
        x: -50,
        y: 25
    }];
    // 教程方向键按钮已禁用
    // for (var i = 0; i < arrowsControlData.length; i++) {
    //     var d = arrowsControlData[i];
    //     var a = game.add.sprite(d.x, d.y, 'texture_atlas', 'tutorial/arrow_' + d.name);
    //     groupArrowsControl.add(a);
    //     a.anchor.setTo(0.5);
    // }

    var swipeHelp = this.createAnimHandSwipe();
    this.app.level.field.add(swipeHelp.root);
    swipeHelp.root.visible = false;
    tutorial.swipeHelp = swipeHelp;
    tutorial.isSwipeShow = false;

    tutorial.do = function(action, data) {
        if (action == 'start') {
            arrowLine.visible = true;
            self.app.level.field.setChildIndex(arrowLine, 1);

            // 桌面端和移动端都显示滑动提示（小手+箭头）
            swipeHelp.root.visible = true;
            self.app.level.field.bringToTop(swipeHelp.root);
            // 位置上移到猫的位置（y: 620 -> 420）
            swipeHelp.play('right', 300, 420);

            tutorial.isSwipeShow = true;
            self.app.level.field.cat.addOnMoveListener(tutorial.onCatMoveListener, self);
        }

        if (action == 'hide') {
            if (tutorial.isSwipeShow) {
                tutorial.isSwipeShow = false;
                swipeHelp.hide(false);
            }

            arrowLine.visible = false;
            groupArrowsControl.visible = false;
            swipeHelp.root.visible = false;
        }

        //console.log('tutorial do:', action, ',', data);
    };

    tutorial.onCatMoveListener = function(data) {
        if (tutorial.isSwipeShow) {
            tutorial.isSwipeShow = false;
            swipeHelp.hide(true);
        }
    };

    this.tutorial = tutorial;
};

ScreenGame.prototype.hideUI = function() {
    this.tweenAnimations['button_replay'].gotoAndPlay(1, 'hide');
    this.tweenAnimations['button_pause'].gotoAndPlay(1, 'hide');
    this.tweenAnimations['button_undo'].gotoAndPlay(1, 'hide');
    this.tweenAnimations['group_numbers'].gotoAndPlay(1, 'hide');
};

ScreenGame.prototype.showUI = function() {
    this.tweenAnimations['button_replay'].gotoAndPlay(1, 'show');
    this.tweenAnimations['button_pause'].gotoAndPlay(1, 'show');
    this.tweenAnimations['button_undo'].gotoAndPlay(1, 'show');
    this.tweenAnimations['group_numbers'].gotoAndPlay(1, 'show');
};

ScreenGame.prototype.goShow = function(type, onC) {
    BasicWindow.prototype.goShow.apply(this, parametrs);


    var self = this;
    if (type == 'from_screen_level_select' || type == 'from_screen_main_menu') {
        this.x = 720;
        // Util.tweenTo(this, 13/30*1000, {x:-22}, 6/30*1000, Phaser.Easing.Quadratic.InOut, function()
        // {
        // 	Util.tweenTo(self, 4/30*1000, {x:0}, 0, Phaser.Easing.Quadratic.InOut);
        // });

        Util.setTimer(function() {
            self.tweenAnimations['this'].gotoAndPlay(1, 'from_screen_level_select');

            self.buttonsTopGroup.visible = true;
            self.buttonUndoGroup.visible = true;
            self.stepsGroup.visible = true;

            self.showUI();
        }, parametrs.timeDelayShowScreen + 5 / 30 * 1000);

        this.app.waterTweenAnimation.gotoAndPlay(1, 'flurry');

        Util.setTimer(function() {
            self.show();
        }, 30 / 30 * 1000);
    }
};

ScreenGame.prototype.goHide = function(type, onC) {
    BasicWindow.prototype.goHide.apply(this, parametrs);


    var self = this;
    if (type == 'to_screen_level_select' || type == 'to_screen_main_menu') {
        this.x = 0;
        // Util.tweenTo(this, 4/30*1000, {x:-22}, 0, Phaser.Easing.Quadratic.InOut, function()
        // {
        // 	Util.tweenTo(self, 13/30*1000, {x:720}, 0, Phaser.Easing.Quadratic.InOut);
        // });

        self.tweenAnimations['this'].gotoAndPlay(1, 'to_screen_level_select');

        // this.tweenAnimations['button_replay'].gotoAndPlay(1, 'hide');
        // this.tweenAnimations['button_pause'].gotoAndPlay(1, 'hide');
        // this.tweenAnimations['button_undo'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }
}

ScreenGame.prototype.show = function(type) {
    BasicWindow.prototype.show.apply(this, parametrs);
}

ScreenGame.prototype.hide = function(type) {
    BasicWindow.prototype.hide.apply(this, parametrs);


    this.level.clearLevel();

    this.buttonUndoGroup.visible = false;
    this.buttonsTopGroup.visible = false;
    this.stepsGroup.visible = false;

    this.tutorial.do('hide');
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var WindowPause = function() {
    BasicWindow.apply(this, arguments);
};
WindowPause.prototype = Object.create(BasicWindow.prototype);
WindowPause.prototype.constructor = WindowPause;

WindowPause.prototype.init = function(data) {
    var self = this;

    this.parentContainer = this.app.windowsContainer;
    this.name = 'window_pause';

    this.initBgCat();

    this.buttonPlay = new BasicButton(this, 'gui/button_play', function() {
        if (self.state != 'show') return;

        self.goHide('right');
        self.app.getWindow('screen_game').showUI();
    });
    this.buttonPlay.y = 290 - 152;

    this.buttonMoreGames = new BasicButton(this, 'gui/button_more_games', function() {
        if (self.state != 'show') return;

        self.app.do('on_action_more_games');
    });
    this.buttonMoreGames.x = 0;
    this.buttonMoreGames.y = 290;
    this.buttonMoreGames.alpha = 0; // 隐藏按钮

    this.buttonLevelSelect = new BasicButton(this, 'gui/button_level_select', function() {
        if (self.state != 'show') return;

        self.goHide('right');
        self.app.switchScreen('screen_level_select');
    });
    this.buttonLevelSelect.x = -120;
    this.buttonLevelSelect.y = 250;

    this.buttonAudio = new ButtonAudio(this, 'gui/button_audio_on_large', 'gui/button_audio_off_large', function() {
        if (self.state != 'show') return;

        self.app.setAudioMode('toggle');
    });
    this.buttonAudio.x = 120;
    this.buttonAudio.y = 250;
    this.buttonAudio.alpha = 0; // 隐藏按钮

    this.elements = [];
    this.elements['this'] = this;
    this.elements['button_play'] = this.buttonPlay;
    this.elements['button_more_games'] = this.buttonMoreGames;
    this.elements['button_level_select'] = this.buttonLevelSelect;
    this.elements['button_audio'] = this.buttonAudio;
    this.initTweenAnimations();

    this.app.onSwipe.push({
        f: function(pStart, pEnd, angle) {
            if (this.state == 'show' && angle >= 90 && angle < 270) {
                this.goHide('right');
                this.app.getWindow('screen_game').showUI();
            } else if (this.state == 'show' && (angle >= 270 || angle < 90)) {
                this.goHide('right');
                this.app.switchScreen('screen_level_select')
            }
        },
        c: this
    });


    BasicWindow.prototype.init.apply(this, parametrs);
};

WindowPause.prototype.initBgCat = function() {
    var self = this;

    this.catGroup = game.add.group(this);
    this.catGroup.y = 74;

    this.catParts = [];
    var partsData = [];
    partsData['body'] = {
        name: 'body',
        frames: [{
            x: 0,
            y: -31.35,
            scaleXY: 1.0
        }, {
            x: 0,
            y: -34,
            scaleXY: 1.016
        }]
    };
    partsData['tummy'] = {
        name: 'tummy',
        frames: [{
            x: 0,
            y: 60,
            scaleXY: 1
        }, {
            x: 0,
            y: 55,
            scaleXY: 1.046
        }]
    };
    partsData['paw_1'] = {
        name: 'paw_1',
        frames: [{
            x: -109,
            y: -30,
            angle: -16.9
        }, {
            x: -106,
            y: -45,
            angle: -25.5
        }]
    };
    partsData['paw_2'] = {
        name: 'paw_2',
        frames: [{
            x: 109,
            y: -30,
            angle: 16.9
        }, {
            x: 106,
            y: -45,
            angle: 25.5
        }]
    };
    partsData['eye_left'] = {
        name: 'eye_close',
        frames: [{
            x: -69,
            y: -153,
            scaleXY: 1,
            angle: 0
        }, {
            x: -69,
            y: -159,
            scaleXY: 1.078,
            angle: -2
        }]
    };
    partsData['eye_right'] = {
        name: 'eye_close',
        frames: [{
            x: 69,
            y: -153,
            scaleXY: 1,
            angle: 0
        }, {
            x: 69,
            y: -159,
            scaleXY: 1.078,
            angle: 2
        }]
    };
    partsData['cheek_left'] = {
        name: 'cheek',
        frames: [{
            x: -68,
            y: -110
        }, {
            x: -68,
            y: -119
        }]
    };
    partsData['cheek_right'] = {
        name: 'cheek',
        frames: [{
            x: 68,
            y: -110
        }, {
            x: 68,
            y: -119
        }]
    };
    partsData['mouth'] = {
        name: 'mouth_1',
        frames: [{
            x: -3,
            y: -122,
            scaleXY: 1
        }, {
            x: -3,
            y: -131,
            scaleXY: 0.949
        }]
    };
    partsData['nose'] = {
        name: 'nose',
        frames: [{
            x: -3,
            y: -130
        }, {
            x: -3,
            y: -139
        }]
    };
    partsData['zZz_1'] = {
        name: 'zZz',
        frames: [{
            x: 111,
            y: -257,
            scaleXY: 1.0,
            angle: -8
        }, {
            x: 106,
            y: -253,
            scaleXY: 0.809,
            angle: 1.8
        }]
    };
    partsData['zZz_2'] = {
        name: 'zZz',
        frames: [{
            x: 160,
            y: -188,
            scaleXY: 0.6,
            angle: 25
        }, {
            x: 156,
            y: -185,
            scaleXY: 0.731,
            angle: 10.5
        }]
    };
    this.partsData = partsData;

    for (var key in partsData) {
        var partData = partsData[key];
        var data = partData.frames[0];
        var part = createCatPart(partData.name, data.x, data.y, data.angle, data.scaleX, data.scaleY, data.scaleXY);

        if (partData.frames.length > 1) {
            var timeline = [];
            timeline['anim'] =
                new TweenAnimationTimeline(1, partData.frames[0], Phaser.Easing.Quadratic.InOut,
                    20, partData.frames[1], Phaser.Easing.Quadratic.InOut,
                    40, partData.frames[0]);
            partData.tweenAnimation = new TweenAnimation(part, timeline);
            partData.tweenAnimation.loop = true;
        }
    }

    function createCatPart(name, x, y, angle, scaleX, scaleY, scaleXY) {
        if (angle == undefined) angle = 0;
        if (scaleX == undefined) scaleX = 1;
        if (scaleY == undefined) scaleY = 1;
        if (scaleXY != undefined) scaleX = scaleY = scaleXY;

        var part = game.add.sprite(x, y, 'cat_bg_' + name);
        self.catGroup.add(part);
        part.anchor.setTo(0.5);
        part.angle = angle;
        part.scale.x = scaleX;
        part.scale.y = scaleY;

        return part;
    }
}

WindowPause.prototype.initTweenAnimations = function() {
    this.tweenTimelines = [];
    this.tweenAnimations = [];

    this.tweenTimelines['this'] = [];
    this.tweenTimelines['this']['show_normal'] =
        new TweenAnimationTimeline(1, {
                x: 720
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                x: 0
            });
    this.tweenTimelines['this']['hide_normal'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                x: -720
            });
    this.tweenTimelines['this']['hide_right'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                x: 720
            });

    this.tweenTimelines['button_play'] = [];
    this.tweenTimelines['button_play']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_play']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });

    this.tweenTimelines['button_more_games'] = [];
    this.tweenTimelines['button_more_games']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_more_games']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });

    this.tweenTimelines['button_level_select'] = [];
    this.tweenTimelines['button_level_select']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_level_select']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });

    this.tweenTimelines['button_audio'] = [];
    this.tweenTimelines['button_audio']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_audio']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });

    for (var key in this.elements) {
        var object = this.elements[key];
        this.tweenAnimations[key] = new TweenAnimation(object, this.tweenTimelines[key]);
    }
};

WindowPause.prototype.goShow = function(type, onC) {
    if (this.state != 'hide') return;

    BasicWindow.prototype.goShow.apply(this, parametrs);


    var self = this;
    if (type == 'normal') {
        this.x = 720;
        this.tweenAnimations['this'].gotoAndPlay(1, 'show_normal');

        this.tweenAnimations['button_play'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_more_games'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_level_select'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_audio'].gotoAndPlay(1, 'show');

        for (var key in this.partsData) {
            var partData = this.partsData[key];
            partData.tweenAnimation.gotoAndPlay(1, 'anim');
        }

        this.app.getWindow('screen_game').hideUI();

        Util.setTimer(function() {
            self.show();
        }, 20 / 30 * 1000);
    }

    this.app.setPause(true);
};

WindowPause.prototype.goHide = function(type, onC) {
    if (this.state != 'show') return;

    BasicWindow.prototype.goHide.apply(this, parametrs);


    var self = this;
    if (type == 'normal') {
        this.tweenAnimations['this'].gotoAndPlay(1, 'hide_normal');

        this.tweenAnimations['button_play'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_more_games'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_level_select'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_audio'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }

    if (type == 'right') {
        this.tweenAnimations['this'].gotoAndPlay(1, 'hide_right');

        this.tweenAnimations['button_play'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_more_games'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_level_select'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_audio'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }

    this.app.setSoundCatSleep('off');
}

WindowPause.prototype.show = function(type) {
    BasicWindow.prototype.show.apply(this, parametrs);


    this.app.setSoundCatSleep('on');
}

WindowPause.prototype.hide = function(type) {
    BasicWindow.prototype.hide.apply(this, parametrs);


    for (var key in this.partsData) {
        var partData = this.partsData[key];
        partData.tweenAnimation.stop();
    }

    this.app.setPause(false);
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var WindowLevelComplete = function() {
    BasicWindow.apply(this, arguments);
};
WindowLevelComplete.prototype = Object.create(BasicWindow.prototype);
WindowLevelComplete.prototype.constructor = WindowPause;

WindowLevelComplete.prototype.init = function(data) {
    var self = this;

    this.parentContainer = this.app.windowsContainer;
    this.name = 'window_level_complete';

    this.initBgCat();

    this.buttonPlay = new BasicButton(this, 'gui/button_play_medium', function() {
        if (self.state != 'show') return;

        self.playNextLevel();
    });
    this.buttonPlay.y = 261;

    this.buttonLevelSelect = new BasicButton(this, 'gui/button_level_select', function() {
        if (self.state != 'show') return;

        self.goHide('right');
        self.app.switchScreen('screen_level_select');
    });
    this.buttonLevelSelect.x = -142;
    this.buttonLevelSelect.y = 208;

    this.buttonReplay = new BasicButton(this, 'gui/button_replay_large', function() {
        if (self.state != 'show') return;

        self.goHide('normal');
        self.app.level.nextLevel(self.app.level.info.num);
    });
    this.buttonReplay.x = 142;
    this.buttonReplay.y = 208;

    this.stars = [createStar(-135, -245, -20, 0), createStar(0, -272, 0, 1), createStar(135, -245, 20, 2)];

    function createStar(x, y, angle, n) {
        var starStructure = new Object();
        starStructure.x = x;
        starStructure.y = y;
        starStructure.n = n;

        var explosion = game.add.sprite(0, 0, 'gui_small_stars_explosion_frame_0001');
        self.add(explosion);
        explosion.x = x;
        explosion.y = y;
        explosion.angle = angle;
        var explosionAnim = Util.addAnimation(explosion, {
            key: 'anim',
            name: 'gui/small_stars_explosion/frame_',
            n: 13,
            isCurrent: true
        });
        explosion.pivot.x = 265 / 2 - 5;
        explosion.pivot.y = 251 / 2;
        explosion.visible = false;
        starStructure.explosion = explosion;
        starStructure.explosionAnim = explosionAnim;

        var star = game.add.sprite(0, 0, 'gui_level_complete_star');
        self.add(star);
        star.anchor.setTo(0.5);
        starStructure.star = star;
        star.visible = false;

        var timeline = [];
        timeline['anim'] =
            new TweenAnimationTimeline(20 + n * 6, {
                    x: -162 + x,
                    y: -194 + y,
                    angle: 36 + angle,
                    scaleXY: 0.632
                }, Phaser.Easing.Quadratic.InOut,
                20 + 5 + n * 6, {
                    x: 0 + x,
                    y: -9 + y,
                    angle: 3.2 + angle,
                    scaleXY: 1.219
                }, Phaser.Easing.Quadratic.InOut,
                20 + 7 + n * 6, {
                    x: 0 + x,
                    y: 0 + y,
                    angle: 0 + angle,
                    scaleXY: 0.927
                }, Phaser.Easing.Quadratic.Out,
                20 + 9 + n * 6, {
                    x: 0 + x,
                    y: 0 + y,
                    angle: 0 + angle,
                    scaleXY: 1.0
                });
        starStructure.tweenAnimation = new TweenAnimation(star, timeline);

        starStructure.do = function(action, data) {
            if (action == 'play_show') {
                star.visible = true;
                starStructure.tweenAnimation.gotoAndPlay(1, 'anim');

                var delay = (20 + (n + 1) * 7) / 30 * 1000;

                Util.setTimer(function() {
                    self.tweenAnimations['cat'].gotoAndPlay(1, 'star');
                    self.tweenAnimations['button_play'].gotoAndPlay(1, 'star');
                    self.tweenAnimations['button_level_select'].gotoAndPlay(1, 'star');
                    self.tweenAnimations['button_replay'].gotoAndPlay(1, 'star');

                    explosion.visible = true;
                    explosionAnim.frame = 1;
                    explosionAnim.play();

                    App.getInstance().playSound('sound_star_' + (n + 1));
                }, delay);
            }

            if (action == 'hide') {
                star.visible = false;
                explosion.visible = false;
            }
        };

        return starStructure;
    }

    this.elements = [];
    this.elements['this'] = this;
    this.elements['cat'] = this.catGroup;
    this.elements['button_play'] = this.buttonPlay;
    this.elements['button_level_select'] = this.buttonLevelSelect;
    this.elements['button_replay'] = this.buttonReplay;
    this.initTweenAnimations();

    this.app.onSwipe.push({
        f: function(pStart, pEnd, angle) {
            if (this.state == 'show' && angle >= 90 && angle < 270) this.playNextLevel();
            else if (this.state == 'show' && (angle >= 270 || angle < 90)) {
                this.goHide('right');
                this.app.switchScreen('screen_level_select')
            }
        },
        c: this
    });
    BasicWindow.prototype.init.apply(this, parametrs);
};

WindowLevelComplete.prototype.playNextLevel = function() {
    if (this.state != 'show') return;

    var nextN = self.app.level.info.num + 1;
    if (nextN <= 40) {
        this.goHide('normal');
        this.app.level.nextLevel(self.app.level.info.num + 1);
    } else {
        this.goHide('right');
        this.app.switchScreen('screen_main_menu');
    }
};

WindowLevelComplete.prototype.initBgCat = function() {
    var self = this;

    this.catGroup = game.add.group(this);
    this.catGroup.y = 74;

    this.catParts = [];
    var partsData = [];
    partsData['body'] = {
        name: 'body',
        frames: [{
                x: 0,
                y: -29,
                scaleXY: 1.0,
                angle: 0
            },
            {
                x: -22,
                y: -37,
                scaleX: 0.996,
                scaleY: 1.024,
                angle: -4.7
            },
            {
                x: 13,
                y: -38,
                scaleX: 1.0,
                scaleY: 1.024,
                angle: 4.4
            }
        ]
    };

    partsData['tummy'] = {
        name: 'tummy',
        frames: [{
                x: 0,
                y: 62,
                scaleXY: 1.0
            },
            {
                x: -14,
                y: 57,
                scaleX: 0.996,
                scaleY: 1.039,
                angle: -4.7
            },
            {
                x: 6,
                y: 61,
                scaleX: 1.0,
                scaleY: 1.021,
                angle: 4.4
            }
        ]
    };

    partsData['paw_1'] = {
        name: 'paw_3',
        frames: [{
                x: -160,
                y: -101,
                scaleXY: 1.0,
                angle: -1.5
            },
            {
                x: -188,
                y: -121,
                scaleX: 0.996,
                scaleY: 0.986,
                angle: 9
            },
            {
                x: -138,
                y: -140,
                scaleX: 1,
                scaleY: 0.99,
                angle: 18
            }
        ]
    };

    partsData['paw_2'] = {
        name: 'paw_4',
        frames: [{
                x: 163,
                y: -102,
                scaleXY: 1.0,
                angle: 4.7
            },
            {
                x: 125,
                y: -149,
                scaleX: 0.996,
                scaleY: 0.986,
                angle: -13.7
            },
            {
                x: 178,
                y: -122,
                scaleX: 1.0,
                scaleY: 0.99,
                angle: -3.4
            }
        ]
    };

    partsData['eye_left'] = {
        name: 'eye_open',
        frames: [{
                x: -69,
                y: -149,
                scaleX: 1.026,
                scaleY: 0.910,
                angle: 0
            },
            {
                x: -102,
                y: -162,
                scaleX: 1.0,
                scaleY: 0.970,
                angle: -4.7
            },
            {
                x: -47,
                y: -168,
                scaleX: 1.0,
                scaleY: 0.970,
                angle: 4.4
            }
        ]
    };

    partsData['eye_right'] = {
        name: 'eye_open',
        frames: [{
                x: 69,
                y: -149,
                scaleX: 1.026,
                scaleY: 0.910,
                angle: 0
            },
            {
                x: 34,
                y: -174,
                scaleX: 1.0,
                scaleY: 0.970,
                angle: -4.7
            },
            {
                x: 90,
                y: -158,
                scaleX: 1.0,
                scaleY: 0.970,
                angle: 4.4
            }
        ]
    };

    partsData['cheek_left'] = {
        name: 'cheek',
        frames: [{
                x: -68,
                y: -103,
                scaleXY: 1,
                angle: 0
            },
            {
                x: -97,
                y: -117,
                scaleXY: 1.043,
                angle: -4.7
            },
            {
                x: -49,
                y: -122,
                scaleXY: 1.043,
                angle: 4.4
            }
        ]
    };

    partsData['cheek_right'] = {
        name: 'cheek',
        frames: [{
                x: 68,
                y: -103,
                scaleXY: 1,
                angle: 0
            },
            {
                x: 38,
                y: -128,
                scaleXY: 1.033,
                angle: -4.7
            },
            {
                x: 87,
                y: -112,
                scaleXY: 1.033,
                angle: 4.4
            }
        ]
    };

    partsData['mouth'] = {
        name: 'mouth_2',
        frames: [{
                x: 0,
                y: -99,
                scaleX: 1,
                scaleY: 0.787,
                angle: 0
            },
            {
                x: -29,
                y: -114,
                scaleX: 1.042,
                scaleY: 1.058,
                angle: -4.7
            },
            {
                x: 18,
                y: -107,
                scaleX: 1.042,
                scaleY: 1.058,
                angle: 4.4
            }
        ]
    };

    partsData['nose'] = {
        name: 'nose',
        frames: [{
                x: -1.3,
                y: -123
            },
            {
                x: -33,
                y: -143,
                angle: -4.7
            },
            {
                x: 19,
                y: -137,
                angle: 4.4
            }
        ]
    };
    //partsData['zZz_1'] = {name:'zZz', frames:[{x:111, y:-257, scaleXY:1.0, angle:-8}, {x:106, y:-253, scaleXY:0.809, angle:1.8}]};
    //partsData['zZz_2'] = {name:'zZz', frames:[{x:160, y:-188, scaleXY:0.6, angle:25}, {x:156, y:-185, scaleXY:0.731, angle:10.5}]};
    this.partsData = partsData;

    for (var key in partsData) {
        var partData = partsData[key];
        var data = partData.frames[0];
        var part = createCatPart(partData.name, data.x, data.y, data.angle, data.scaleX, data.scaleY, data.scaleXY);

        if (partData.frames.length > 1) {
            var timeline = [];
            timeline['anim'] =
                new TweenAnimationTimeline(1, partData.frames[0], Phaser.Easing.Quadratic.Out,
                    11, partData.frames[1], Phaser.Easing.Quadratic.In,
                    21, partData.frames[0], Phaser.Easing.Quadratic.Out,
                    31, partData.frames[2], Phaser.Easing.Quadratic.In,
                    41, partData.frames[0]);
            partData.tweenAnimation = new TweenAnimation(part, timeline);
            partData.tweenAnimation.loop = true;
        }
    }

    function createCatPart(name, x, y, angle, scaleX, scaleY, scaleXY) {
        if (angle == undefined) angle = 0;
        if (scaleX == undefined) scaleX = 1;
        if (scaleY == undefined) scaleY = 1;
        if (scaleXY != undefined) scaleX = scaleY = scaleXY;

        var part = game.add.sprite(x, y, 'cat_bg_' + name);
        self.catGroup.add(part);
        part.anchor.setTo(0.5);
        part.angle = angle;
        part.scale.x = scaleX;
        part.scale.y = scaleY;

        return part;
    }
}

WindowLevelComplete.prototype.initTweenAnimations = function() {
    this.tweenTimelines = [];
    this.tweenAnimations = [];

    this.tweenTimelines['this'] = [];
    this.tweenTimelines['this']['show_normal'] =
        new TweenAnimationTimeline(1, {
                x: -720
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                x: 0
            });
    this.tweenTimelines['this']['hide_normal'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                x: -720
            });
    this.tweenTimelines['this']['hide_right'] =
        new TweenAnimationTimeline(1, {
                x: 0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                x: 720
            });

    this.tweenTimelines['cat'] = [];
    this.tweenTimelines['cat']['star'] =
        new TweenAnimationTimeline(1, {
                y: 74
            }, Phaser.Easing.Quadratic.InOut,
            3, {
                y: 74 + 8
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                y: 74
            });

    this.tweenTimelines['button_play'] = [];
    this.tweenTimelines['button_play']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_play']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });
    this.tweenTimelines['button_play']['star'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            3, {
                scaleXY: 1.067
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.0
            });

    this.tweenTimelines['button_level_select'] = [];
    this.tweenTimelines['button_level_select']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_level_select']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });
    this.tweenTimelines['button_level_select']['star'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            3, {
                scaleXY: 1.067
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.0
            });

    this.tweenTimelines['button_replay'] = [];
    this.tweenTimelines['button_replay']['show'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            11, {
                scaleXY: 1.132
            }, Phaser.Easing.Quadratic.InOut,
            14, {
                scaleXY: 0.905
            }, Phaser.Easing.Quadratic.Out,
            17, {
                scaleXY: 1.047
            }, Phaser.Easing.Quadratic.Out,
            20, {
                scaleXY: 1.0
            });
    this.tweenTimelines['button_replay']['hide'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            4, {
                scaleXY: 1.085
            }, Phaser.Easing.Quadratic.InOut,
            16, {
                scaleXY: 0.789
            });
    this.tweenTimelines['button_replay']['star'] =
        new TweenAnimationTimeline(1, {
                scaleXY: 1.0
            }, Phaser.Easing.Quadratic.InOut,
            3, {
                scaleXY: 1.067
            }, Phaser.Easing.Quadratic.InOut,
            5, {
                scaleXY: 1.0
            });

    for (var key in this.elements) {
        var object = this.elements[key];
        this.tweenAnimations[key] = new TweenAnimation(object, this.tweenTimelines[key]);
    }
};

WindowLevelComplete.prototype.goShow = function(type, onC) {
    if (this.state != 'hide') return;

    BasicWindow.prototype.goShow.apply(this, parametrs);


    var self = this;
    if (type == 'normal') {
        this.x = -720;
        this.tweenAnimations['this'].gotoAndPlay(1, 'show_normal');

        this.tweenAnimations['button_play'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_level_select'].gotoAndPlay(1, 'show');
        this.tweenAnimations['button_replay'].gotoAndPlay(1, 'show');

        var stars = this.app.level.info.stars;
        for (var i = 0; i < stars; i++) this.stars[i].do('play_show');

        for (var key in this.partsData) {
            var partData = this.partsData[key];
            partData.tweenAnimation.gotoAndPlay(1, 'anim');
        }

        this.app.getWindow('screen_game').hideUI();

        Util.setTimer(function() {
            self.show();
        }, (20 + 7 * stars) / 30 * 1000);
    }
};

WindowLevelComplete.prototype.goHide = function(type, onC) {
    if (this.state != 'show') return;

    BasicWindow.prototype.goHide.apply(this, parametrs);


    var self = this;
    if (type == 'normal') {
        this.tweenAnimations['this'].gotoAndPlay(1, 'hide_normal');

        this.tweenAnimations['button_play'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_level_select'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_replay'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }

    if (type == 'right') {
        this.tweenAnimations['this'].gotoAndPlay(1, 'hide_right');

        this.tweenAnimations['button_play'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_level_select'].gotoAndPlay(1, 'hide');
        this.tweenAnimations['button_replay'].gotoAndPlay(1, 'hide');

        Util.setTimer(function() {
            self.hide();
        }, 30 / 30 * 1000);
    }
}

WindowLevelComplete.prototype.show = function(type) {
    BasicWindow.prototype.show.apply(this, parametrs);
}

WindowLevelComplete.prototype.hide = function(type) {
    BasicWindow.prototype.hide.apply(this, parametrs);


    for (var key in this.partsData) {
        var partData = this.partsData[key];
        partData.tweenAnimation.stop();
    }

    for (var i = 0; i < 3; i++) this.stars[i].do('hide');
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//