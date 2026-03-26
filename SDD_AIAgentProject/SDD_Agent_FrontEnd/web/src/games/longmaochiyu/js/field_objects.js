var Level = function(container) {
    this.container = container;
    this.app = App.getInstance();
    this.field = new Field(this.container);
    this.fieldState = 'free';
    this.gameplayState = 'none';
    this.info = null;
    this.screenGame = this.app.getWindow('screen_game');
    this.app.onSwipe.push({
        f: this.onSwipe,
        c: this
    });
    this.saveSteps = [];
    //this.field.import('{"objects":[{"key":"decoration","i":0,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":1,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":2,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":2,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":3,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":4,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":5,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":6,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":7,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":8,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":6,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":5,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":4,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":3,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"cat","segments":[{"key":"cat_segment","i":6,"j":9,"kind":"head"},{"key":"cat_segment","i":6,"j":10,"kind":"body"},{"key":"cat_segment","i":6,"j":11,"kind":"body"},{"key":"cat_segment","i":5,"j":11,"kind":"body"},{"key":"cat_segment","i":4,"j":11,"kind":"back"}]},{"key":"fish","i":4,"j":8},{"key":"fish","i":2,"j":6}],"cat":{"key":"cat","segments":[{"key":"cat_segment","i":6,"j":9,"kind":"head"},{"key":"cat_segment","i":6,"j":10,"kind":"body"},{"key":"cat_segment","i":6,"j":11,"kind":"body"},{"key":"cat_segment","i":5,"j":11,"kind":"body"},{"key":"cat_segment","i":4,"j":11,"kind":"back"}]}}');
};

Level.prototype.onKeyDown = function(key) {
    var dir = '';
    if (key.keyCode == Phaser.KeyCode.W || key.keyCode == Phaser.KeyCode.UP) dir = 'up';
    if (key.keyCode == Phaser.KeyCode.S || key.keyCode == Phaser.KeyCode.DOWN) dir = 'down';
    if (key.keyCode == Phaser.KeyCode.A || key.keyCode == Phaser.KeyCode.LEFT) dir = 'left';
    if (key.keyCode == Phaser.KeyCode.D || key.keyCode == Phaser.KeyCode.RIGHT) dir = 'right';

    // if(key.keyCode == Phaser.KeyCode.Q && this.gameplayState == 'play') this.levelComplete();

    if (dir != '' && this.gameplayState == 'play' && !this.app.isPause) this.field.cat.move(dir);
    if (this.gameplayState == 'play' && key.keyCode == Phaser.KeyCode.SPACEBAR) this.undoStep();
    if (this.gameplayState == 'level_complete' && (key.keyCode == Phaser.KeyCode.SPACEBAR || key.keyCode == Phaser.KeyCode.ENTER)) {
        var windowLevelComplete = this.app.getWindow('window_level_complete');
        windowLevelComplete.playNextLevel();
    }
};

Level.prototype.onSwipe = function(pStart, pEnd, angle) {
    var dir = '';
    if (angle > 270 - 45 && angle <= 270 + 45) dir = 'up';
    else if (angle > 90 - 45 && angle <= 90 + 45) dir = 'down';
    else if (angle > 180 - 45 && angle <= 180 + 45) dir = 'left';
    else if (angle > 270 + 45 || angle <= 0 + 45) dir = 'right';

    if (dir != '' && this.gameplayState == 'play' && !this.app.isPause && this.screenGame.state == 'show') this.field.cat.move(dir);
};

Level.prototype.undoStep = function() {
    if (this.gameplayState == 'play' && !this.app.isPause && this.field.cat != null && !this.field.cat.isOnStairs && this.field.cat.state == 'wait') {
        var l = this.saveSteps.length;
        if (l > 0) {
            var oldStars = this.info.stars;
            this.info.steps = this.saveSteps[l - 1];
            this.calculateStars();
            this.screenGame.steps.setNAnim(this.info.steps);
            this.saveSteps.length = l - 1;

            if (this.info.stars > oldStars) this.screenGame.steps.setStarsCount(this.info.stars);
        }

        this.field.loadFieldState();
    }
};

Level.prototype.isAllQuietly = function() {
    if (this.fieldState != 'busy' || this.gameplayState != 'play') return false;
    return this.field.isPhyWait() && !this.field.cat.isOnStairs;
};

Level.prototype.levelComplete = function() {
    if (this.gameplayState == 'level_complete') return;

    this.gameplayState = 'level_complete';
    this.app.playSound('sound_win');

    if (this.info.num == 0) parametrs.isTutorialComplete = true;

    // 12й - -1 рыбка
    // 13й - -2 рыбки
    // 15й - -1 рыбка
    // 16й - -1 рыбка
    // 17й - -2 рыбки
    // 18й - -1 рыбка
    // 19й - -2 рыбки
    // 23й - -1 рыбка

    // 	 if(this.info.num == 12 && this.info.fishTotal == this.info.fishCollect + 1) this.info.stars = 3;
    // else if(this.info.num == 13 && this.info.fishTotal == this.info.fishCollect + 2) this.info.stars = 3;
    // else if(this.info.num == 15 && this.info.fishTotal == this.info.fishCollect + 1) this.info.stars = 3;
    // else if(this.info.num == 16 && this.info.fishTotal == this.info.fishCollect + 1) this.info.stars = 3;
    // else if(this.info.num == 17 && this.info.fishTotal == this.info.fishCollect + 2) this.info.stars = 3;
    // else if(this.info.num == 18 && this.info.fishTotal == this.info.fishCollect + 1) this.info.stars = 3;
    // else if(this.info.num == 19 && this.info.fishTotal == this.info.fishCollect + 2) this.info.stars = 3;
    // else if(this.info.num == 23 && this.info.fishTotal == this.info.fishCollect + 1) this.info.stars = 3;
    // else if(this.info.num == 37 && this.info.fishCollect == 0) this.info.stars = 1;
    // else this.info.stars = (this.info.fishTotal == this.info.fishCollect)?3:2;

    var levelInfo = this.app.getLevelInfo(this.info.num);
    if (levelInfo.stars < this.info.stars) levelInfo.stars = this.info.stars;

    this.app.getWindow('window_level_complete').goShow('normal')

    var nextLevelInfo = this.app.getLevelInfo(this.info.num + 1);
    if (nextLevelInfo != null) nextLevelInfo.avaiable = true;
    if (this.info.num == 50) {
        document.title = "「龙猫吃鱼」我的龙猫已经通吃全部" + this.info.num + "个关卡的小鱼哦，快来挑战我吧！";
    } else if (this.info.num < 3) {
        document.title = "「龙猫吃鱼」爱吃鱼的龙猫怎么才能吃掉小鱼呢？重重关卡等你解密！";
    } else {
        document.title = "「龙猫吃鱼」我的龙猫闻腥而动，已经吃到第" + this.info.num + "关，快来玩一把！";
    };
    SHARE_DESCC();
    this.app.do('memory_save');

    //console.log(this.info);
};

Level.prototype.clearLevel = function() {
    if (this.fieldState == 'free') return;

    this.fieldState = 'free';
    this.gameplayState = 'none';

    this.field.clear();

    this.info = null;
};

Level.prototype.startLevel = function(n) {
    if (this.fieldState != 'free') this.clearLevel();

    this.fieldState = 'busy';
    this.gameplayState = 'play';

    var levelInfo = this.app.getLevelInfo(n);
    this.field.import(levelInfo.buildString);
    this.info = {
        num: n,
        stars: 3,
        fishTotal: this.field.getFishTotal(),
        fishCollect: 0,
        steps: 0,
        stepsTotal: levelInfo.steps
    };

    if (n == 0) this.screenGame.tutorial.do('start');

    this.saveSteps = [];

    this.screenGame.steps.reset();
};

Level.prototype.restartLevel = function() {
    if (this.fieldState == 'none' || this.gameplayState != 'play') return;

    var self = this;

    this.gameplayState = 'restart';
    this.app.screenOver.visible = true;
    this.app.screenOver.alpha = 0;
    Util.tweenTo(this.app.screenOver, 3 / 30 * 1000, {
        alpha: 1
    }, 0, Phaser.Easing.Linear.None, function() {
        var num = self.info.num;
        self.clearLevel();
        self.startLevel(num);
        self.gameplayState = 'restart';
        Util.tweenTo(self.app.screenOver, 2 / 30 * 1000, {
            alpha: 0
        }, 0, Phaser.Easing.Linear.None, function() {
            self.app.screenOver.visible = false;
            self.gameplayState = 'play';
        });
    });
    document.title = "「龙猫吃鱼」我的龙猫在第" + this.info.num + "关迷失了方向，怎么才能吃到更多小鱼呢？";
    SHARE_DESCC();
    this.app.playSound('sound_restart');
};

Level.prototype.nextLevel = function(n) {
    if (this.fieldState == 'none') return;

    var self = this;

    this.gameplayState = 'next_level';

    Util.tweenTo(this.screenGame, 4 / 30 * 1000, {
        x: 24
    }, 0, Phaser.Easing.Quadratic.InOut, function() {
        Util.tweenTo(self.screenGame, 11 / 30 * 1000, {
            x: -720
        }, 0, Phaser.Easing.Quadratic.InOut, function() {
            self.clearLevel();
            self.startLevel(n);
            self.gameplayState = 'next_level';

            Util.setTimer(function() {
                self.app.playSound('sound_change_screen');
            }, 300);

            self.screenGame.tutorial.do('hide');

            self.screenGame.x = 720;
            Util.tweenTo(self.screenGame, 11 / 30 * 1000, {
                x: -24
            }, 0, Phaser.Easing.Quadratic.InOut, function() {
                Util.tweenTo(self.screenGame, 4 / 30 * 1000, {
                    x: 0
                }, 0, Phaser.Easing.Quadratic.InOut, function() {
                    self.freeze();
                    GameAPI.GameBreak.request(pauseGame, resumeGame);
                });
            });
            self.screenGame.showUI();
        });
    });
};

Level.prototype.freeze = function() {
    if (this.gameplayState != 'freeze') {
        //console.log('freeze');

        this.gameplayState = 'freeze';

    }
};

Level.prototype.unfreeze = function() {
    if (this.gameplayState == 'freeze') {
        //console.log('unfreeze');

        this.gameplayState = 'play';
    }
};

Level.prototype.do = function(action, data) {
    if (action == 'cat_move') {
        if (data.type != 'none' && !this.field.cat.isOnStairs) {
            this.saveSteps.push(this.info.steps);

            this.info.steps++;
            var oldStars = this.info.stars;
            this.calculateStars();
            if (this.info.stars < oldStars) this.screenGame.steps.removeStarAnim();

            this.screenGame.steps.setNAnim(this.info.steps);
        }
    }
};

Level.prototype.calculateStars = function() {
    var steps = this.info.steps;
    var total = this.info.stepsTotal;

    if (steps <= total + 2) this.info.stars = 3;
    else if (steps <= total + 2 + 4) this.info.stars = 2;
    else if (steps <= total + 2 + 8) this.info.stars = 1;
    else this.info.stars = 0;
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Field = function(container) {
    Phaser.Group.call(this, game);


    var self = this;
    this.app = App.getInstance();

    container.add(this);

    this.bmdBack = game.add.bitmapData(720, 1100);
    var imgBmdBack = game.add.image(0, 0, this.bmdBack);
    this.add(imgBmdBack);

    this.layerCat = game.add.group(this);
    this.layerContent = game.add.group(this);

    this.bmdOver = game.add.bitmapData(720, 1100);
    var imgBmdOver = game.add.image(0, 0, this.bmdOver);
    this.add(imgBmdOver);

    //this.bmdBack.disableTextureUpload = true;
    //this.bmdOver.disableTextureUpload = true;

    this.fieldWidthAsCells = 11;
    this.fieldHeightAsCells = 13 + 2 + 7;
    this.fieldShiftXAsCells = 5;
    this.fieldShiftYAsCells = 9;
    this.fieldTopBorder = 2;
    this.fieldBotBorder = 14;

    this.cells = [];
    for (var i = 0; i < this.fieldWidthAsCells; i++) {
        this.cells[i] = [];
        for (var j = 0; j < this.fieldHeightAsCells; j++) {
            this.cells[i][j] = new Field.Cell(this, i, j);
        }
    }

    this.cat = null;
    this.stairs = null;
    this.fishs = [];
    this.objects = [];

    this.phyObjects = [];

    this.isRequestCheckFall = false;
    this.isRequestCheckFishsMagnet = false;

    this.fieldStatesSaveData = [];

    this.x = -this.fieldShiftXAsCells * 60;
    this.y = -this.fieldShiftYAsCells * 60 + 18;

    this.app.addForUpdate(this.update, this);
};
Field.prototype = Object.create(Phaser.Group.prototype);
Field.prototype.constructor = Field;

Field.prototype.update = function() {
    if (this.isRequestCheckFall && this.isPhyWait()) {
        this.isRequestCheckFall = false;
        this.checkFall();

        this.requestCheckFishsMagnet();
    }

    if (this.isRequestCheckFishsMagnet && this.isPhyWait()) {
        this.isRequestCheckFishsMagnet = false;
        this.checkFishsMagnet();
    }
};

Field.prototype.getCellByIJ = function(i, j) {
    if (i >= 0 && i < this.fieldWidthAsCells && j >= 0 && j < this.fieldHeightAsCells) return this.cells[i][j];

    return null;
};

Field.prototype.sortCatContainer = function() {
    this.layerCat.sort('z_index', Phaser.Group.SORT_ASCENDING);
};

Field.prototype.getNearestCellsForFront = function(dir, cells, groundFilters) {
    var couples = [];
    var l = undefined;

    var sX = 0;
    var sY = 0;
    if (dir == 'down') sY = 1;
    else if (dir == 'up') sY = -1;
    else if (dir == 'right') sX = 1;
    else if (dir == 'left') sX = -1;

    var sN = 0;

    var p = (dir == 'down' || dir == 'up') ? 'j' : 'i';

    for (var i = 0; i < cells.length; i++) {
        var c = cells[i];
        var findedCell = this.getCellByIJ(c.i + sX, c.j + sY);
        if (findedCell != null) {
            var lastI = findedCell.i;
            var lastJ = findedCell.j;
            var ssNN = 0;
            while (true) {
                if (findedCell == null) {
                    findedCell = this.getCellByIJ(lastI, lastJ);
                    ssNN = (sX == 0) ? sY : sX;
                    break;
                } else if (findedCell.getObjectsByFilters(groundFilters).length != 0) break;
                else {
                    lastI = findedCell.i;
                    lastJ = findedCell.j;
                    findedCell = this.getCellByIJ(findedCell.i + sX, findedCell.j + sY);
                }
            }

            if (l == undefined || Math.abs(findedCell[p] - c[p]) < Math.abs(l)) {
                l = findedCell[p] - c[p];
                couples = [];
                couples.push({
                    objectCell: c,
                    groundCell: findedCell
                });

                sN = ssNN;
            } else if (Math.abs(findedCell[p] - c[p]) == Math.abs(l)) {
                couples.push({
                    objectCell: c,
                    groundCell: findedCell
                });
            }
        } else {
            if (l != undefined && l > 0) couples = [];
            l = 0;
            sN = (sX == 0) ? sY : sX;
            couples.push({
                objectCell: c,
                groundCell: findedCell
            });
        }
    }
    //console.log(sN);

    return {
        couples: couples,
        distance: l - sY - sX + sN
    };
};

Field.prototype.addObject = function(object) {
    var n = this.objects.indexOf(object);
    if (n == -1) this.objects.push(object);
};

Field.prototype.removeObject = function(object) {
    var n = this.objects.indexOf(object);
    if (n != -1) this.objects.splice(n, 1);
};

// Field.prototype.addTempTween = function(tween)
// {
// 	var n = this.tempTweens.indexOf(tween);
// 	if(n == -1) this.tempTweens.push(tween);
// };

// Field.prototype.removeTempTween = function(tween)
// {
// 	var n = this.tempTweens.indexOf(tween);
// 	if(n != -1) this.tempTweens.splice(n, 1);
// };

Field.prototype.addPhyObject = function(object) {
    var n = this.phyObjects.indexOf(object);
    if (n == -1) this.phyObjects.push(object);
};

Field.prototype.removePhyObject = function(object) {
    var n = this.phyObjects.indexOf(object);
    if (n != -1) this.phyObjects.splice(n, 1);
};

Field.prototype.requestCheckFall = function() {
    this.isRequestCheckFall = true;
};

Field.prototype.checkFall = function() {
    for (var i = 0; i < this.phyObjects.length; i++) this.phyObjects[i].updateMaxFallD();

    this.phyObjects.sort(function(a, b) {
        if (a.cell == null || b.cell == null) console.log(a, b);

        var z1 = a.maxFallD;
        var z2 = b.maxFallD;
        if (z1 == 0) z1 = 1000;
        if (z2 == 0) z2 = 1000;

        return z1 - z2;
    });

    //for(var i = 0; i < this.phyObjects.length; i++) console.log(this.phyObjects[i], this.phyObjects[i].maxFallD);

    //console.log(this.phyObjects);

    for (var i = 0; i < this.phyObjects.length; i++) {
        this.phyObjects[i].checkFall();
    }
};

Field.prototype.getObjectFall = function(cells, groundFilter) {
    var d = undefined;

    var isFall = true;
    var cellsCheck = [];
    for (var i = 0; i < cells.length; i++) {
        var cellDown = this.getCellByIJ(cells[i].i, cells[i].j + 1);
        if (cellDown != null && cells.indexOf(cellDown) == -1 && cellDown.getObjectsByFilters(groundFilter).length != 0) {
            isFall = false;
            //break;
        }

        if (cellDown != null && cells.indexOf(cellDown) == -1) cellsCheck.push(cellDown);
    }

    var cellsStay = [];

    if (isFall) {
        for (var i = 0; i < cellsCheck.length; i++) {
            var rayCast = cellsCheck[i].rayCast('down', groundFilter);
            var dd = cellsCheck[i].distanceToCell(rayCast.cell);
            if (d == undefined || dd < d) {
                d = dd;
                cellsStay = [];
                cellsStay.push(rayCast.cell);
            } else if (dd == d) cellsStay.push(rayCast.cell);
        }
    } else {
        for (var i = 0; i < cellsCheck.length; i++) {
            if (cellsCheck[i].getObjectsByFilters(groundFilter).length != 0) cellsStay.push(cellsCheck[i]);
        }
    }

    if (d == undefined) d = 0;

    return {
        d: d,
        cells: cellsStay
    };
};

Field.prototype.tweenFall = function(object, distance, onC) {
    var self = this;

    var time = 4 / 30 * 1000;
    Util.tweenTo(object, time, {
        y: object.y + parametrs.cellSize
    }, 0, Phaser.Easing.Cubic.In, function() {
        //self.removeTempTween(tween);
        if (distance > 1) {
            distance -= 1;
            time = (distance * 1.3) / 30 * 1000;
            Util.tweenTo(object, time, {
                y: object.y + distance * parametrs.cellSize
            }, 0, Phaser.Easing.Linear.None, function() {
                //self.removeTempTween(tween);
                //Util.tweenTo(object, 5 / 30 * 1000, {scaleX:1, scaleY:1}, 0, Phaser.Easing.Back.InOut);
                if (onC != undefined) onC();
            });
            //self.addTempTween(tween);
        } else if (onC != undefined) onC();
    });
    //this.addTempTween(tween);
};

Field.prototype.isPhyWait = function() {
    for (var i = 0; i < this.phyObjects.length; i++) {
        var object = this.phyObjects[i];
        if (object.state != 'wait') return false;
    }

    return true;
}

Field.prototype.requestCheckFishsMagnet = function() {
    this.isRequestCheckFishsMagnet = true;
};

Field.prototype.checkFishsMagnet = function() {
    for (var i = 0; i < this.fishs.length; i++) this.fishs[i].checkMagnet();
};

Field.prototype.getFishTotal = function() {
    return this.fishs.length;
};

Field.prototype.saveFieldState = function() {
    var objects = [];

    for (var i = 0; i < this.objects.length; i++) {
        var object = this.objects[i];
        if (object instanceof Cat || object instanceof Block || (object instanceof Fish && !object.isEat)) {
            var d = this.getObjectExportData(object);
            if (d != null) objects.push(d);
        }
    }

    this.fieldStatesSaveData.push(objects);
};

Field.prototype.loadFieldState = function() {
    var l = this.fieldStatesSaveData.length;
    if (l == 0) return;

    var objects = this.fieldStatesSaveData[l - 1];
    this.fieldStatesSaveData.splice(l - 1, 1);

    this.clear('undo');

    for (var i = 0; i < objects.length; i++) {
        var data = objects[i];
        this.createObjectByExportData(data);
    }

    if (this.cat != null) this.cat.tweenJelly();
    this.checkFishsMagnet();

    this.app.playSound('sound_undo');

    this.app.level.info.fishCollect = this.app.level.info.fishTotal - this.getFishTotal();
};

Field.prototype.clear = function(type) {
    if (type == undefined) type = 'all';

    //game.tweens.removeAll();
    game.tweens.removeFrom(this, true);
    game.tweens.removeFrom(this.layerCat, true);
    game.tweens.removeFrom(this.layerContent, true);

    var onDestroy = [];
    for (var i = 0; i < this.objects.length; i++) {
        var object = this.objects[i];
        if (type == 'all') onDestroy.push(object);
        else if (type == 'undo' && (object instanceof Cat || object instanceof Fish || object instanceof Block)) onDestroy.push(object);
    }
    for (var i = 0; i < onDestroy.length; i++) onDestroy[i].destroy();

    this.layerCat.x = 0;
    this.layerCat.y = 0;
    this.layerCat.pivot.x = 0;
    this.layerCat.pivot.y = 0;
    this.layerCat.scale.x = 1;
    this.layerCat.scale.y = 1;

    this.isRequestCheckFall = false;
    this.isRequestCheckFishsMagnet = false;



    if (type == 'all') {
        this.bmdBack.clear();
        this.bmdOver.clear();

        this.fieldStatesSaveData = [];
    }

    // =============================================================== //
    // var c = 0;
    // for(var i = 0; i < this.fieldWidthAsCells; i++)
    // {
    // 	for(var j = 0; j < this.fieldHeightAsCells; j++)
    // 	{
    // 		c += this.cells[i][j].objects.length;
    // 		//if(this.cells[i][j].objects.length > 0) console.log(this.cells[i][j].objects[0].cell);
    // 	}
    // }
    //
    // console.log('Field Clear: objects - ' + c);
    // =============================================================== //
};

Field.prototype.export = function() {
    //console.log('Export: ');
    var data = new Object();
    data.objects = [];
    for (var i = 0; i < this.objects.length; i++) {
        var object = this.objects[i];
        var d = this.getObjectExportData(object);
        if (d != null) data.objects.push(d);
    }

    //if(this.stairs != null) data.stairs = getObjectData(this.stairs);
    //else data.stairs = null;

    if (this.cat != null) data.cat = this.getObjectExportData(this.cat);
    else data.cat = null;

    data = JSON.stringify(data);

    //console.log(data);

    return data;
};

Field.prototype.import = function(data) {
    var self = this;

    //data = '{\"objects\":[{\"key\":\"decoration\",\"i\":5,\"j\":9,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":9,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":9,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":10,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":11,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":5,\"j\":11,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":11,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":10,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":5,\"j\":10,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":10,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":9,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":9,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":10,\"info\":{\"type\":\"normal\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":10,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":2,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":2,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":10,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":2,\"j\":10,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":5,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":8,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":5,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":5,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":10,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":10,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":5,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":3,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"cat\",\"segments\":[{\"key\":\"cat_segment\",\"i\":4,\"j\":7,\"kind\":\"head\"},{\"key\":\"cat_segment\",\"i\":4,\"j\":8,\"kind\":\"back\"}]},{\"key\":\"block\",\"i\":3,\"j\":6,\"info\":{\"kind\":\"x3\",\"matrix\":[[1],[1],[1]],\"isRotate\":false}},{\"key\":\"block\",\"i\":4,\"j\":3,\"info\":{\"kind\":\"x3\",\"matrix\":[[1,1,1]],\"isRotate\":true}},{\"key\":\"block\",\"i\":7,\"j\":4,\"info\":{\"kind\":\"x1\",\"matrix\":[[1]],\"isRotate\":true}},{\"key\":\"decoration\",\"i\":9,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":3,\"flipX\":true,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":9,\"j\":11,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":6,\"flipX\":true,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":1,\"j\":9,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":6,\"flipX\":false,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":3,\"j\":7,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"v\",\"n\":5,\"flipX\":false,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":6,\"j\":7,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"v\",\"n\":1,\"flipX\":false,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":7,\"j\":7,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"v\",\"n\":6,\"flipX\":false,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":2,\"j\":9,\"info\":{\"type\":\"normal\",\"kind\":\"plant\",\"o\":\"h\",\"n\":2,\"flipX\":false,\"shiftX\":0,\"shiftY\":30}},{\"key\":\"decoration\",\"i\":6,\"j\":8,\"info\":{\"type\":\"normal\",\"kind\":\"plant\",\"o\":\"v\",\"n\":3,\"flipX\":false,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":5,\"j\":8,\"info\":{\"type\":\"normal\",\"kind\":\"plant\",\"o\":\"v\",\"n\":2,\"flipX\":false,\"shiftX\":30,\"shiftY\":0}},{\"key\":\"stairs\",\"i\":1,\"j\":4},{\"key\":\"fish\",\"i\":7,\"j\":7},{\"key\":\"fish\",\"i\":8,\"j\":6},{\"key\":\"spike\",\"i\":8,\"j\":12},{\"key\":\"decoration\",\"i\":4,\"j\":13,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":4,\"j\":14,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":13,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":6,\"j\":14,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":14,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":7,\"j\":13,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"v\",\"n\":6,\"flipX\":false,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":3,\"j\":13,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":3,\"flipX\":false,\"shiftX\":0,\"shiftY\":30}},{\"key\":\"decoration\",\"i\":8,\"j\":7,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":6,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":5,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":4,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":3,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":2,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":13,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":8,\"j\":14,\"info\":{\"type\":\"back\",\"kind\":\"wall\"}},{\"key\":\"decoration\",\"i\":9,\"j\":14,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":1,\"flipX\":true,\"shiftX\":0,\"shiftY\":-30}},{\"key\":\"decoration\",\"i\":9,\"j\":12,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":4,\"flipX\":true,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":9,\"j\":7,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":2,\"flipX\":true,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":9,\"j\":5,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":7,\"flipX\":true,\"shiftX\":0,\"shiftY\":0}},{\"key\":\"decoration\",\"i\":9,\"j\":3,\"info\":{\"type\":\"back\",\"kind\":\"plant\",\"o\":\"h\",\"n\":5,\"flipX\":true,\"shiftX\":0,\"shiftY\":0}}]}';

    if (data != null) {
        this.clear();

        data = JSON.parse(data);

        for (var i = 0; i < data.objects.length; i++) {
            var info = data.objects[i];
            var object = this.createObjectByExportData(info);


            //console.log(this.fieldBotBorder, info.j, object);
            if (object.cell.j == 14 && object instanceof Decoration && object.tags.indexOf('decoration_wall') != -1 && object.tags.indexOf('type_back') != -1) {
                for (var j = 1; j < 4; j++) {
                    var infoWall = {
                        key: 'decoration',
                        i: info.i,
                        j: info.j + j,
                        info: {
                            kind: 'wall',
                            type: 'back',
                            isWater: true
                        }
                    };
                    this.createObjectByExportData(infoWall);
                }
            }
        }

        var plansVShiftX = [];
        plansVShiftX['1'] = 43;
        plansVShiftX['2'] = 22;
        plansVShiftX['3'] = 43;
        plansVShiftX['4'] = 37;
        plansVShiftX['5'] = 41;
        plansVShiftX['6'] = 65;
        plansVShiftX['7'] = 65;

        var decorations = [];
        for (var i = 0; i < this.objects.length; i++)
            if (this.objects[i] instanceof Decoration) decorations.push(this.objects[i]);
        decorations.sort(function(a, b) {
            return a.z_index - b.z_index
        });
        for (var i = 0; i < decorations.length; i++) {
            var decoration = decorations[i];
            var sprite = decoration.getSprite();
            var spriteKey = decoration.info.spriteKey;

            var flipX = sprite.scale.x == -1;

            sprite.x -= sprite.pivot.x;
            sprite.y -= sprite.pivot.y;

            if (flipX) {
                var k = decoration.info.n + '';
                var shift = plansVShiftX[k];
                //console.log(k, shift);
                sprite.x -= shift - 22;
            }

            var bmd = decoration.bmd == 'back' ? this.bmdBack : this.bmdOver;
            bmd.draw(sprite);

            cache.putObject(spriteKey, sprite);
        }

        this.checkFishsMagnet();
    }

    //cache.logInfo();
};

Field.prototype.getObjectExportData = function(object) {
    var i = object.cell.i;
    var j = object.cell.j;

    var info = (object.info == undefined) ? null : object.info;

    if (object instanceof Decoration) return {
        key: 'decoration',
        i: i,
        j: j,
        info: info
    };
    if (object instanceof Spike) return {
        key: 'spike',
        i: i,
        j: j
    };
    if (object instanceof Fish) return {
        key: 'fish',
        i: i,
        j: j
    };
    if (object instanceof Block) return {
        key: 'block',
        i: i,
        j: j,
        info: info
    };

    if (object instanceof Stairs) return {
        key: 'stairs',
        i: i,
        j: j
    };
    if (object instanceof Cat.Segment) return {
        key: 'cat_segment',
        i: i,
        j: j,
        kind: object.kind
    };

    if (object instanceof Cat) {
        var data = {};
        data = {
            key: 'cat',
            segments: []
        };
        for (var i = 0; i < object.segments.length; i++) {
            data.segments.push(this.getObjectExportData(object.segments[i]));
        }
        return data;
    }

    return null;
};

Field.prototype.createObjectByExportData = function(data) {
    var cell = this.getCellByIJ(data.i, data.j);

    if (data.key == 'decoration') return new Decoration(cell, data.info, true);
    if (data.key == 'spike') return new Spike(cell);
    if (data.key == 'fish') return new Fish(cell);
    if (data.key == 'block') return new Block(cell, data.info);
    if (data.key == 'stairs') return new Stairs(cell);
    if (data.key == 'cat') {
        var cat = new Cat(this.getCellByIJ(data.segments[0].i, data.segments[0].j));
        for (var i = 1; i < data.segments.length; i++) {
            var segmentData = data.segments[i];
            new Cat.Segment(cat, this.getCellByIJ(segmentData.i, segmentData.j), segmentData.kind);
        }

        return cat;
    }

    return null;
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
Field.Cell = function(field, i, j) {
    this.field = field;
    this.i = i;
    this.j = j;
    this.x = this.i * parametrs.cellSize;
    this.y = this.j * parametrs.cellSize;

    this.objects = [];
};

Field.Cell.prototype.addObject = function(object) {
    var n = this.objects.indexOf(object);
    if (n == -1) this.objects.push(object);
};

Field.Cell.prototype.removeObject = function(object) {
    var n = this.objects.indexOf(object);
    if (n != -1) this.objects.splice(n, 1);
};

Field.Cell.prototype.getObjectByFilter = function(filter) {
    if (this.objects.length == 0) return null;

    for (var i = 0; i < this.objects.length; i++) {
        if (Util.checkTagsByFilter(this.objects[i].tags, filter)) return this.objects[i];
    }

    return null;
};

Field.Cell.prototype.getObjectsByFilters = function(filters) {
    if (this.objects.length == 0) return [];

    var objects = [];
    for (var i = 0; i < this.objects.length; i++) {
        for (var j = 0; j < filters.length; j++) {
            if (Util.checkTagsByFilter(this.objects[i].tags, filters[j])) {
                objects.push(this.objects[i]);
                break;
            }
        }
    }

    return objects;
};

Field.Cell.prototype.getNeighbor = function(dir, filter) {
    var cell = null;

    if (dir == 'up') cell = this.field.getCellByIJ(this.i, this.j - 1);
    if (dir == 'right') cell = this.field.getCellByIJ(this.i + 1, this.j);
    if (dir == 'down') cell = this.field.getCellByIJ(this.i, this.j + 1);
    if (dir == 'left') cell = this.field.getCellByIJ(this.i - 1, this.j);

    if (filter != undefined && cell != null) {
        var object = cell.getObjectByFilter(filter);
        return object;
    } else return cell;
};

Field.Cell.prototype.getNeighbors = function(filter) {
    var neighbors = [];

    var dirs = ['up', 'right', 'down', 'left'];
    for (var i = 0; i < dirs.length; i++) neighbors.push(this.getNeighbor(dirs[i], filter));

    return neighbors;
};

Field.Cell.prototype.getAreaByMatrix = function(matrix) {
    var cells = [];
    for (var i = 0; i < matrix.length; i++) {
        for (var j = 0; j < matrix[i].length; j++) {
            if (matrix[i][j] == 1) {
                var cell = this.field.getCellByIJ(this.i + i, this.j + j);
                if (cell != null) cells.push(cell);
            }
        }
    }

    return cells;
};

Field.Cell.prototype.rayCast = function(dir, targetFilters, breakFilters) {
    var sX = 0;
    var sY = 0;

    if (dir == 'up') sY = -1;
    if (dir == 'right') sX = 1;
    if (dir == 'left') sX = -1;
    if (dir == 'down') sY = 1;

    var cell = this.field.getCellByIJ(this.i + sX, this.j + sY);
    var lastI = this.i;
    var lastJ = this.j;

    while (cell != null) {
        lastI = cell.i;
        lastJ = cell.j;

        if (breakFilters != undefined && cell.getObjectsByFilters(breakFilters).length > 0) return {
            type: 'break',
            cell: cell
        };
        else if (cell.getObjectsByFilters(targetFilters).length > 0) return {
            type: 'found',
            cell: cell
        };
        else cell = this.field.getCellByIJ(cell.i + sX, cell.j + sY);
    }

    return {
        type: 'out',
        cell: this.field.getCellByIJ(lastI, lastJ)
    };
};

Field.Cell.prototype.distanceToCell = function(cell) {
    return Util.distance(this.i, this.j, cell.i, cell.j);
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Decoration = function(cell, info, isOnlyData) {
    this.field = cell.field;
    this.cell = cell;
    this.kind = info.kind;
    this.type = info.type;
    this.info = info;

    if (isOnlyData == undefined) isOnlyData = false;
    this.isOnlyData = isOnlyData;

    this.tags = ['decoration_' + info.kind, 'type_' + info.type];

    this.isExist = true;

    this.sprite = null;
    this.spriteKey = null;

    cell.addObject(this);

    this.bmd = (this.type == 'back') ? 'back' : 'over';
    if (this.type == 'normal' && this.kind == 'plant' && Util.randomRangeInt(1, 5) <= 3) this.bmd = 'back';

    // if(!this.isOnlyData)
    // {
    // this.layer = (this.type == 'back')?this.field.layerDecorationBack:this.field.layerDecorationOver;
    // if(this.type == 'normal' && this.kind == 'plant' && Util.randomRangeInt(1, 5) <= 3) this.layer = this.field.layerDecorationBack;

    this.updateSprite();
    if (this.kind == 'wall') this.updateNeighborsWall();
    // }

    this.z_index = 0;
    if (this.type == 'back' && this.kind == 'plant') this.z_index = 1;
    if (this.type == 'back' && this.kind == 'wall') this.z_index = 2;
    if (this.type == 'normal' && this.kind == 'plant') this.z_index = 3;
    if (this.type == 'normal' && this.kind == 'wall') this.z_index = 7;

    this.field.addObject(this);
};

Decoration.prototype.getSprite = function() {
    var sprite = cache.takeObject(this.info.spriteKey);
    sprite.x = this.cell.x;
    sprite.y = this.cell.y;
    sprite.anchor.setTo(0);

    var pivotX = 30;
    var pivotY = 30;
    if ((this.type == 'back' || this.type == 'normal') && this.kind == 'plant') {
        pivotX = 28;
        pivotY = 75 - 34;
    }
    if (this.type == 'normal' && this.kind == 'wall') {
        pivotX = pivotY = 34;
    }

    sprite.pivot.x = pivotX;
    sprite.pivot.y = pivotY;

    if (this.info.shiftX != undefined) sprite.x += this.info.shiftX;
    if (this.info.shiftY != undefined) sprite.y += this.info.shiftY;
    if (this.info.flipX != undefined && this.info.flipX == true) sprite.scale.x = -1;

    return sprite;
};

Decoration.prototype.updateSprite = function(action, data) {
    //if(this.isOnlyData) return;

    var self = this;

    var mask;

    if (this.kind == 'wall') {
        if (this.info.isWater != undefined) this.info.spriteKey = 'wall_water';
        else {
            var filter = (this.type == 'back') ? Util.filterDecorationWallBack : Util.filterDecorationWallNormal;
            var neighbors = this.cell.getNeighbors(filter);
            mask = Util.getWallMask(neighbors);
            if (this.type == 'back' && (mask == '1110' || mask == '0111' || mask == '1011' || mask == '1101' || mask == '1010' || mask == '0101')) mask = '1111';

            this.info.spriteKey = 'wall_' + this.type + '_' + mask;

            if (this.type == 'normal' && this.kind == 'wall' && mask == '1111') this.z_index = 4;
            else if (this.type == 'normal' && this.kind == 'wall' && (mask == '1110' || mask == '0111' || mask == '1011' || mask == '1101')) this.z_index = 5;
            else if (this.type == 'normal' && this.kind == 'wall' && (mask == '1100' || mask == '0110' || mask == '0011' || mask == '1001')) this.z_index = 6;
        }

        if (!this.isOnlyData) {
            setSprite();
            if (mask == '1000' || mask == '0100' || mask == '0010' || mask == '0001') this.sprite.bringToTop();
            else this.sprite.sendToBack();
        }
    } else if (this.kind == 'plant') {
        if (action != undefined && action == 'update_plant_n') this.info.n = data;
        if (action != undefined && action == 'flip_x') this.info.flipX = data;
        if (action != undefined && action == 'update_shift') {
            this.info.shiftX = data.x;
            this.info.shiftY = data.y;
        }

        this.info.spriteKey = 'plants_' + this.type + '_' + this.info.o + '_' + this.info.n;

        if (!this.isOnlyData) {
            setSprite();
            self.sprite.sendToBack();
        }
    }

    function setSprite() {
        if (self.sprite != null) cache.putObject(self.spriteKey, self.sprite);

        self.sprite = self.getSprite();
        self.layer.add(self.sprite);

        self.spriteKey = self.info.spriteKey;
        // if(self.sprite != null) cache.putObject(self.spriteKey, self.sprite);

        // self.sprite = cache.takeObject(key);
        // self.layer.add(self.sprite);
        // self.sprite.x = self.cell.x;
        // self.sprite.y = self.cell.y;
        // self.sprite.anchor.setTo(0);

        // var pivotX = 30;
        // var pivotY = 30;
        // if((self.type == 'back' || self.type == 'normal') && self.kind == 'plant')
        // {
        // 	pivotX = 28;
        // 	pivotY = 75 - 34;
        // }
        // if(self.type == 'normal' && self.kind == 'wall')
        // {
        // 	//pivotX = pivotY = self.sprite.width / 2;

        // 	pivotX = pivotY = 34;
        // 	//console.log(mainContainer.scale.x);
        // 	//self.sprite.scale.x = self.sprite.scale.y = 1 + 1-mainContainer.scale.x;

        // 	// if(mask == '1111') pivotX = pivotY = 30;
        // 	// if(mask == '0111' || mask == '1101' || mask == '1100') pivotX = pivotY = 32;
        // }

        // self.sprite.pivot.x = pivotX;
        // self.sprite.pivot.y = pivotY;

        // if(self.info.shiftX != undefined) self.sprite.x += self.info.shiftX;
        // if(self.info.shiftY != undefined) self.sprite.y += self.info.shiftY;
        // if(self.info.flipX != undefined && self.info.flipX == true) self.sprite.scale.x = -1;

        // self.spriteKey = key;
    }
};

Decoration.prototype.updateNeighborsWall = function() {
    var filter = (this.type == 'back') ? Util.filterDecorationWallBack : Util.filterDecorationWallNormal;
    var neighbors = this.cell.getNeighbors(filter);
    for (var i = 0; i < neighbors.length; i++)
        if (neighbors[i] != null) neighbors[i].updateSprite();
};

Decoration.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        if (this.sprite != null) cache.putObject(this.spriteKey, this.sprite);
        this.sprite = null;

        this.cell.removeObject(this);

        this.updateNeighborsWall();

        this.field.removeObject(this);

        this.field = null;
        this.cell = null;
        this.tags = null;
    }
};
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Spike = function(cell) {
    this.field = cell.field;
    this.cell = cell;

    this.tags = ['spike'];

    this.isExist = true;

    this.sprite = cache.takeObject('spike');
    //this.field.layerContent.add(this.sprite);
    this.sprite.x = this.cell.x;
    this.sprite.y = this.cell.y;
    this.field.bmdOver.draw(this.sprite);
    cache.putObject('spike', this.sprite);

    this.cell.addObject(this);
    this.field.addObject(this);
}

Spike.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        this.sprite = null;

        this.cell.removeObject(this);
        this.field.removeObject(this);

        this.field = null;
        this.cell = null;
        this.tags = null;
    }
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Fish = function(cell) {
    this.field = cell.field;
    this.cell = cell;

    this.tags = ['fish'];

    this.isExist = true;
    this.isEat = false;

    this.app = App.getInstance();

    this.magnetPosition = new Phaser.Point(0, 0);

    this.sprite = game.add.sprite(0, 0, 'fish_disappear_0010');
    this.field.add(this.sprite);
    this.animDisappear = Util.addAnimation(this.sprite, {
        key: 'disappear',
        name: 'fish_disappear_',
        sN: 10,
        n: 21,
        isCurrent: true
    });
    this.sprite.pivot.x = 63 / 2;
    this.sprite.pivot.y = 30;
    this.sprite.x = this.cell.x;
    this.sprite.y = this.cell.y + Util.randomRangeInt(-5, 5);

    this.tween = null;
    this.tweenFish(Util.randomRangeInt(0, 1));

    this.cell.addObject(this);
    this.field.addObject(this);

    this.field.fishs.push(this);
}

Fish.prototype.eat = function() {
    this.isEat = true;

    if (this.tween != null) game.tweens.remove(this.tween);
    this.tween = this.tween = Util.tweenTo(this.sprite, 10 / 30 * 1000, {
        x: this.cell.x,
        y: this.cell.y
    }, 0, Phaser.Easing.Quadratic.Out);

    this.animDisappear.play();

    var self = this;
    this.animDisappear.onComplete.add(function() {
        self.destroy();
    }, this);

    this.app.playSound('sound_cat_eat');

    this.app.level.info.fishCollect++;
};

Fish.prototype.tweenFish = function(v) {
    var self = this;
    if (v == undefined) v = true;

    var sY = this.cell.y + (v ? 7 : -7);
    this.tween = Util.tweenTo(this.sprite, 45 / 30 * 1000, {
        y: sY
    }, 0, Phaser.Easing.Quadratic.InOut, function() {
        self.tween = null;
        if (self.isExist && self.magnetPosition.x == 0 && self.magnetPosition.y == 0) self.tweenFish(!v);
    });
};

Fish.prototype.checkMagnet = function() {
    var self = this;

    var p = getMagnetPosition();
    if (p.x != this.magnetPosition.x || p.y != this.magnetPosition.y) {
        this.magnetPosition = p;

        if (this.tween != null) game.tweens.remove(this.tween);
        this.tween = Util.tweenTo(this.sprite, 20 / 30 * 1000, {
            x: this.cell.x + this.magnetPosition.x * 5,
            y: this.cell.y + this.magnetPosition.y * 13
        }, 0, Phaser.Easing.Back.Out, function() {
            self.tween = null;
            if (self.magnetPosition.x == 0 && self.magnetPosition.y == 0 && self.isExist) self.tweenFish();
        });
    }

    function getMagnetPosition() {
        var p = new Phaser.Point(0, 0);
        var neighbors = self.cell.getNeighbors();
        for (var i = 0; i < neighbors.length; i++) {
            var cell = neighbors[i];
            if (cell != null && cell.getObjectsByFilters(Util.filtersFishMagnet).length > 0 && i != 2) {
                p.x += cell.i - self.cell.i;
                p.y += cell.j - self.cell.j;
            }
        }

        return p;
    };
};

Fish.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        if (this.tween != null) game.tweens.remove(this.tween);
        this.tween = null;

        //cache.putObject('fish', this.sprite);
        this.sprite.destroy();
        this.sprite = null;

        this.cell.removeObject(this);
        this.field.removeObject(this);

        this.field.fishs.splice(this.field.fishs.indexOf(this), 1);

        this.field = null;
        this.cell = null;
        this.tags = null;
    }
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Stairs = function(cell) {
    this.field = cell.field;
    this.cell = cell;

    this.tags = ['stairs'];

    this.isExist = true;

    this.light = cache.takeObject('stairs_light');
    //this.field.layerContent.add(this.light);
    this.light.x = cell.x;
    this.light.y = 0;
    this.field.bmdBack.draw(this.light, cell.x - 85, 0);
    cache.putObject('stairs_light', this.light);

    //this.light.sendToBack();

    var sectionsCount = this.cell.j - this.field.fieldTopBorder + 2;
    this.sections = [];
    for (var i = 0; i < sectionsCount; i++) {
        var c = this.field.getCellByIJ(this.cell.i, this.cell.j - i);

        var sprite = cache.takeObject('stairs_section');
        //this.field.layerContent.add(sprite);
        sprite.x = c.x;
        sprite.y = c.y;
        //sprite.bringToTop();
        this.field.bmdBack.draw(sprite);
        cache.putObject('stairs_section', sprite);

        c.addObject(this);

        this.sections.push({
            cell: c
        });
    }

    this.cell.addObject(this);
    this.field.addObject(this);

    this.field.stairs = this;

    //console.log('Stairs create!');
}

Stairs.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;


        this.light = null;

        for (var i = 0; i < this.sections.length; i++) {
            var section = this.sections[i];
            section.cell.removeObject(this);
            //cache.putObject('stairs_section', section.sprite);
        }
        this.sections = null;

        this.cell.removeObject(this);
        this.field.removeObject(this);

        this.field.stairs = null;

        this.field = null;
        this.cell = null;
        this.tags = null;

        //console.log('Stairs destroy!');
    }
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var Block = function(cell, info) {
    this.field = cell.field;
    this.cell = cell;
    this.info = info;

    this.tags = ['block'];

    this.isExist = true;
    this.state = 'wait';

    this.w = 60;
    this.h = 60;
    if (info.kind == 'x2') {
        this.w = 120;
        this.h = 60;
    }
    if (info.kind == 'x3') {
        this.w = 180;
        this.h = 60;
    }

    this.sprite = cache.takeObject('block_' + info.kind);
    this.field.layerContent.add(this.sprite);
    //this.sprite.pivot.x = this.sprite.width / 2;
    //this.sprite.pivot.y = this.sprite.height / 2;
    this.sprite.anchor.setTo(0.5);

    if (this.info.isRotate) this.sprite.angle = 90;

    var p = this.getPos(this.cell);
    this.sprite.x = p.x;
    this.sprite.y = p.y;

    this.cells = this.cell.getAreaByMatrix(this.info.matrix);
    for (var i = 0; i < this.cells.length; i++) this.cells[i].addObject(this);

    this.field.addObject(this);
    this.field.addPhyObject(this);

    //this.checkFall();

    // var self = this;
    // setTimeout(function()
    // {
    // 	self.checkFall();
    // }, 500);
}

Block.prototype.getCurW = function() {
    if (this.info.isRotate) return this.h;
    return this.w;
};

Block.prototype.getCurH = function() {
    if (this.info.isRotate) return this.w;
    return this.h;
};

Block.prototype.getPos = function(cell) {
    if (this.info.isRotate) return {
        x: cell.x - 30,
        y: cell.y + this.getCurH() / 2
    };
    return {
        x: cell.x + this.getCurW() / 2,
        y: cell.y + this.getCurH() / 2
    };
};

Block.prototype.isCanMove = function(dir) {
    var filters = [Util.filterDecorationWallNormal, Util.filterFish, Util.filterSpike, Util.filterBlock, Util.filterCatSegment];
    var cellsFront = Util.getCellsFront(this.cells, dir);
    var nearestCells = this.field.getNearestCellsForFront(dir, cellsFront, filters);
    var d = nearestCells.distance;

    var data = {
        isCan: true,
        blocks: [this]
    };

    //console.log(nearestCells);

    if (Math.abs(d) > 0) return data;
    else {
        for (var i = 0; i < nearestCells.couples.length; i++) {
            if (nearestCells.couples[i].groundCell == null) return {
                isCan: false
            };
            var block = nearestCells.couples[i].groundCell.getObjectByFilter(Util.filterBlock);
            if (block == null) return {
                isCan: false
            };

            var blockData = block.isCanMove(dir);
            if (!blockData.isCan) return {
                isCan: false
            };

            for (var j = 0; j < blockData.blocks.length; j++) data.blocks.push(blockData.blocks[j]);
        }

        data.blocks = Util.unique(data.blocks);

        return data;
    }
};

Block.prototype.updateMaxFallD = function() {
    var fall = this.field.getObjectFall(this.cells, Util.filtersBlockFallMaxD);
    this.maxFallD = fall.d;

    var mY = this.cells[0].j;
    for (var i = 1; i < this.cells.length; i++)
        if (this.cells[i].j > mY) mY = this.cells[i].j;
    this.maxFallD = -mY;
};

Block.prototype.checkFall = function() {
    var self = this;

    var fall = this.field.getObjectFall(this.cells, Util.filtersBlockFall);

    if (fall.d > 0) {
        this.state = 'fall';

        var cell = this.field.getCellByIJ(this.cell.i, this.cell.j + fall.d);
        for (var i = 0; i < this.cells.length; i++) this.cells[i].removeObject(this);
        this.cell = cell;
        this.cells = this.cell.getAreaByMatrix(this.info.matrix);
        for (var i = 0; i < this.cells.length; i++) this.cells[i].addObject(this);

        var isFallOut = this.cell.j > this.field.fieldBotBorder;

        this.field.tweenFall(this.sprite, fall.d, function() {
            self.state = 'wait';

            if (isFallOut) self.destroy();
            else self.tweenJelly();
        });
    }
};

Block.prototype.tweenJelly = function(t, onC) {
    var self = this;

    var t1 = 3;
    var t2 = 5;
    var size = '5';
    var ease = Phaser.Easing.Back.Out;

    var w = 6;
    var h = 4;

    if (t == 'lite') {
        t1 = 2;
        t2 = 3;
        w = 6;
        h = 3;
        size = '0';
        ease = Phaser.Easing.Linear.None;
    }

    var sX = (this.getCurW() + w) / this.getCurW();
    var sY = (this.getCurH() - h) / this.getCurH();

    Util.tweenTo(this.sprite, t1 / 30 * 1000, {
        scaleX: sX,
        scaleY: sY,
        y: '+' + size
    }, 0, ease, function() {
        Util.tweenTo(self.sprite, t2 / 30 * 1000, {
            scaleX: 1.0,
            scaleY: 1.0,
            y: '-' + size
        }, 0, ease, function() {
            if (onC != undefined && onC != null) onC();
        });
    });
};

Block.prototype.move = function(moveData) {
    var self = this;

    var ease = moveData.ease;
    var speed = moveData.speed;
    var dir = moveData.dir;
    var distance = moveData.distance;

    var sX = 0;
    var sY = 0;

    if (dir == 'up') sY = -1;
    if (dir == 'right') sX = 1;
    if (dir == 'left') sX = -1;
    if (dir == 'down') sY = 1;
    var cell = this.field.getCellByIJ(this.cell.i + sX * distance, this.cell.j + sY * distance);
    //cell, speed, ease, onC
    //console.log(ease, speed);

    if (this.state == 'wait') {
        this.state = 'move';

        distance = Util.distance(this.cell.x, this.cell.y, cell.x, cell.y);
        var time = distance / speed * 1000;

        for (var i = 0; i < this.cells.length; i++) this.cells[i].removeObject(this);
        this.cell = cell;
        this.cells = this.cell.getAreaByMatrix(this.info.matrix);
        for (var i = 0; i < this.cells.length; i++) this.cells[i].addObject(this);

        var p = this.getPos(cell);

        Util.tweenTo(this.sprite, time, {
            x: p.x,
            y: p.y
        }, 0, ease, function() {
            self.state = 'wait';
        });
    }
};

Block.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        cache.putObject('block_' + this.info.kind, this.sprite);
        this.sprite = null;

        for (var i = 0; i < this.cells.length; i++) this.cells[i].removeObject(this);
        this.cells = null;

        this.info = null;

        this.field.removeObject(this);
        this.field.removePhyObject(this);

        this.field = null;
        this.cell = null;
        this.tags = null;
    }
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//
var EffDust = function(cell, isFlipX) {
    var self = this;

    this.field = cell.field;
    this.cell = cell;

    this.tags = ['eff_dust'];

    this.isExist = true;

    if (isFlipX == undefined) isFlipX = false;

    this.sprite = game.add.sprite(0, 0, 'dust_0001');
    this.field.layerContent.add(this.sprite);
    this.anim = Util.addAnimation(this.sprite, {
        key: 'anim',
        name: 'dust_',
        sN: 1,
        n: 11,
        isCurrent: true
    });
    this.sprite.pivot.x = -5;
    this.sprite.pivot.y = 48;
    this.sprite.x = this.cell.x;
    this.sprite.y = this.cell.y;
    this.sprite.sendToBack();
    if (isFlipX) this.sprite.scale.x = -1;

    this.anim.play();

    this.field.addObject(this);
}
EffDust.prototype.destroy = function() {
    if (this.isExist) {
        this.isExist = false;

        this.sprite.destroy();
        this.sprite = null;

        this.field.removeObject(this);

        this.field = null;
        this.cell = null;
        this.tags = null;
    }
}
//=================================================================================================================//
//=================================================================================================================//
//=================================================================================================================//