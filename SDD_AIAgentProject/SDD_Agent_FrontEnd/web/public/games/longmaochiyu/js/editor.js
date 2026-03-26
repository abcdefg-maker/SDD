var Editor = function() {
    Phaser.Group.call(this, game);


    console.log('Editor: create!');

    mainContainer.add(this);

    var bg = game.add.sprite(0, 0, 'background_main');
    this.add(bg);
    bg.anchor.setTo(0.5);

    this.layerField = game.add.group(this);
    this.layerBrush = game.add.group(this);
    this.layerGui = game.add.group(this);

    this.mode = 'edit';

    this.field = new Field(this.layerField);
    this.brush = new Editor.Brush(this);
    this.levelData = '';

    this.initGui();

    app.addForUpdate(this.update, this);

    this.field.import('{"objects":[{"key":"decoration","i":0,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":1,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":2,"j":9,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":2,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":3,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":4,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":5,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":6,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":7,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":8,"j":12,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":6,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":5,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":4,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"decoration","i":3,"j":13,"info":{"type":"normal","kind":"wall"}},{"key":"cat","segments":[{"key":"cat_segment","i":6,"j":9,"kind":"head"},{"key":"cat_segment","i":6,"j":10,"kind":"body"},{"key":"cat_segment","i":6,"j":11,"kind":"body"},{"key":"cat_segment","i":5,"j":11,"kind":"body"},{"key":"cat_segment","i":4,"j":11,"kind":"back"}]},{"key":"fish","i":4,"j":8},{"key":"fish","i":2,"j":6}],"cat":{"key":"cat","segments":[{"key":"cat_segment","i":6,"j":9,"kind":"head"},{"key":"cat_segment","i":6,"j":10,"kind":"body"},{"key":"cat_segment","i":6,"j":11,"kind":"body"},{"key":"cat_segment","i":5,"j":11,"kind":"body"},{"key":"cat_segment","i":4,"j":11,"kind":"back"}]}}');
};
Editor.prototype = Object.create(Phaser.Group.prototype);
Editor.prototype.constructor = Editor;

Editor.prototype.initGui = function() {
    this.itemButtons = [];

    this.itemButtons.push(new Editor.ButtonItem(this, 'decoration_back_wall', 0, 0));
    this.itemButtons.push(new Editor.ButtonItem(this, 'decoration_back_plants_v', 1, 0));
    this.itemButtons.push(new Editor.ButtonItem(this, 'decoration_back_plants_h', 2, 0));
    this.itemButtons.push(new Editor.ButtonItem(this, 'decoration_normal_wall', 0, 1));
    this.itemButtons.push(new Editor.ButtonItem(this, 'decoration_normal_plants_v', 1, 1));
    this.itemButtons.push(new Editor.ButtonItem(this, 'decoration_normal_plants_h', 2, 1));

    this.itemButtons.push(new Editor.ButtonItem(this, 'spike', 4, 0));
    this.itemButtons.push(new Editor.ButtonItem(this, 'fish', 4, 1));
    this.itemButtons.push(new Editor.ButtonItem(this, 'stairs', 5, 0));
    this.itemButtons.push(new Editor.ButtonItem(this, 'block', 5, 1));

    this.itemButtons.push(new Editor.ButtonItem(this, 'cat', 6, 1));

    this.itemButtons.push(new Editor.ButtonItem(this, 'export', 8, 1));
    this.itemButtons.push(new Editor.ButtonItem(this, 'import', 9, 1));

    this.buttonItemRestart = new Editor.ButtonItem(this, 'restart', 10, 0);
    this.itemButtons.push(this.buttonItemRestart);
    this.buttonItemRestart.visible = false;
    this.buttonItemTest = new Editor.ButtonItem(this, 'test', 10, 1);
    this.itemButtons.push(this.buttonItemTest);
};

Editor.prototype.update = function() {

};

Editor.prototype.setMode = function(mode) {
    if (mode == 'switch') {
        var m = (this.mode == 'edit') ? 'test' : 'edit';
        this.setMode(m);
        return;
    }

    if (this.mode != mode) {
        this.mode = mode;

        if (this.mode == 'test') {
            this.levelData = this.field.export();
            for (var i = 0; i < this.itemButtons.length; i++) this.itemButtons[i].visible = false;

            this.buttonItemTest.visible = true;
            this.buttonItemRestart.visible = true;

            this.field.requestCheckFall();
        }

        if (this.mode == 'edit') {
            this.field.import(this.levelData);
            for (var i = 0; i < this.itemButtons.length; i++) this.itemButtons[i].visible = true;
            this.buttonItemRestart.visible = false;
        }
    }
};

Editor.prototype.do = function(action, data) {
    if (action == 'click_on_button_item') {
        for (var i = 0; i < this.itemButtons.length; i++) {
            if (this.itemButtons[i] == data) this.itemButtons[i].setSelected(true);
            else this.itemButtons[i].setSelected(false);
        }
    }

    if (action == 'restart' && this.mode == 'test') {
        this.field.import(this.levelData);
        this.field.requestCheckFall();
    }
};

Editor.Brush = function(editor) {
    Phaser.Group.call(this, game);


    var self = this;

    this.editor = editor;
    this.field = this.editor.field;
    this.editor.layerBrush.add(this);

    this.cell = null;

    this.mode = 'build';
    this.type = '';

    this.border = game.add.sprite(0, 0, 'texture_atlas', 'cell_border');
    this.add(this.border);
    this.border.anchor.setTo(0.5);

    game.input.onDown.add(this.onDown, this);
    game.input.onUp.add(this.onUp, this);
    game.input.mouse.mouseWheelCallback = function(event) {
        self.onMouseRoll(event);
    };
    game.input.keyboard.onPressCallback = function(key) {
        self.onKeyPress(key);
    };

    this.tagsCellFreeDB = ['wall_back', 'plant_back'];
    this.tagsCellFreeDN = ['wall_normal', 'plant_normal'];
    this.tagsCellFreeC = ['wall_normal', 'plant_normal', 'spike', 'fish', 'block', 'cat_segment'];
    this.tagsCellFreeO = ['wall_normal', 'spike', 'fish', 'block', 'cat_segment'];

    app.addForUpdate(this.update, this);
};
Editor.Brush.prototype = Object.create(Phaser.Group.prototype);
Editor.Brush.prototype.constructor = Editor.Brush;

Editor.Brush.prototype.update = function() {
    if (game.input.keyboard.isDown(Phaser.Keyboard.SPACEBAR)) this.mode = 'destroy';
    else this.mode = 'build';

    this.updateCell();
};

Editor.Brush.prototype.updateCell = function() {
    var k = 1 / mainContainer.scale.x;
    var mouse = new Phaser.Point(game.input.activePointer.x * k, game.input.activePointer.y * k);
    mouse.x -= 720 / 2;
    mouse.y -= 960 / 2;

    var cellX = Math.floor((mouse.x + parametrs.cellSize / 2) / parametrs.cellSize);
    var cellY = Math.floor((mouse.y + parametrs.cellSize / 2) / parametrs.cellSize);

    var cellI = cellX + this.field.fieldShiftXAsCells;
    var cellJ = cellY + this.field.fieldShiftYAsCells;

    if (cellI < 0) cellI = 0;
    if (cellI > this.field.fieldWidthAsCells - 1) cellI = this.field.fieldWidthAsCells - 1;
    if (cellJ < this.field.fieldTopBorder) cellJ = this.field.fieldTopBorder;
    if (cellJ > this.field.fieldBotBorder) cellJ = this.field.fieldBotBorder;

    var isIC = (cellX + this.field.fieldShiftXAsCells) == cellI;
    var isJC = (cellY + this.field.fieldShiftYAsCells) == cellJ;

    this.x = (cellI - this.field.fieldShiftXAsCells) * parametrs.cellSize;
    this.y = (cellJ - this.field.fieldShiftYAsCells) * parametrs.cellSize;

    var cell = this.field.getCellByIJ(cellI, cellJ);
    if (cell != null && isIC && isJC) {
        this.cell = cell;

        if (this.isFill) this.work();
    }
};

Editor.Brush.prototype.onDown = function(target) {
    this.isFill = true;

    this.updateCell();
};

Editor.Brush.prototype.onUp = function(target) {
    this.isFill = false;
};

Editor.Brush.prototype.onMouseRoll = function(event) {
    var rollDir = (event.deltaY < 0) ? 'up' : 'down';
    var plant;

    if (this.cell != null && this.type.indexOf('plants') != -1 && this.editor.mode == 'edit') {
        var plantBack = this.cell.getObjectByFilter(Util.filterDecorationPlantBack);
        var plantNormal = this.cell.getObjectByFilter(Util.filterDecorationPlantNormal);
        if (plantBack != null) plant = plantBack;
        if (plantNormal != null) plant = plantNormal;

        if (plant != null) {
            var orientation = plant.info.o;
            var count = (orientation == 'v') ? parametrs.plants.countOfBackV : parametrs.plants.countOfBackH;
            var n = plant.info.n;
            if (n + 1 > count) n = 1;
            else n = n + 1;

            plant.updateSprite('update_plant_n', n);
        }
    }
    if (this.cell != null && this.type == 'block' && this.editor.mode == 'edit') {
        var block = this.cell.getObjectByFilter(Util.filterBlock);
        if (block != null) {
            var blockCell = block.cell;
            var blockKind = block.info.kind;
            var oldInfo = block.info;

            var n = blockKind.charAt(1);
            if (rollDir == 'down') n++;
            if (rollDir == 'up') n--;
            if (n > 3) n = 1;
            if (n < 1) n = 3;
            blockKind = 'x' + n;

            var blockRotate = block.info.isRotate;

            block.destroy();

            var info = Util.getBlockInfo(blockKind, blockRotate);
            if (this.isCanPlaceBlock(blockCell, info.matrix)) new Block(blockCell, info);
            else new Block(blockCell, oldInfo);
        }
    }
};

Editor.Brush.prototype.onKeyPress = function(key) {
    //console.log(key);
    if ((key == 'r' || key == 'R') && this.cell != null && this.editor.mode == 'edit') {
        var block = this.cell.getObjectByFilter(Util.filterBlock);
        if (block != null) {
            var blockCell = block.cell;
            var blockKind = block.info.kind;
            var oldInfo = block.info;

            var blockRotate = !block.info.isRotate;

            block.destroy();

            var info = Util.getBlockInfo(blockKind, blockRotate);
            var isNew = this.isCanPlaceBlock(blockCell, info.matrix);
            if (isNew) new Block(blockCell, info);
            else new Block(blockCell, oldInfo);
        }
    }

    var shiftDir = '';
    if (key == 'w' || key == 'W') shiftDir = 'up';
    if (key == 's' || key == 'S') shiftDir = 'down';
    if (key == 'a' || key == 'A') shiftDir = 'left';
    if (key == 'd' || key == 'D') shiftDir = 'right';

    if (key == 'c' || key == 'C') this.field.clear();

    if (this.cell != null && shiftDir != '' && this.editor.mode == 'edit') {
        var plant = this.cell.getObjectByFilter(Util.filterDecorationPlantNormal);
        if (plant == null) plant = this.cell.getObjectByFilter(Util.filterDecorationPlantBack);

        if (plant != null) this.movePlant(plant, shiftDir);
    }

    if (this.field.cat != null && shiftDir != '' && this.editor.mode == 'test' && !this.field.cat.isOnStairs) {
        this.field.cat.move(shiftDir);
    }

    if (this.field.cat != null && (key == 'q' || key == 'Q') && this.field.isPhyWait() && !this.field.cat.isOnStairs) {
        this.field.loadFieldState();
    }
};

Editor.Brush.prototype.movePlant = function(plant, dir) {
    var shiftX = plant.info.shiftX;
    var shiftY = plant.info.shiftY;

    if (dir == 'up') shiftY -= 30;
    if (dir == 'down') shiftY += 30;
    if (dir == 'left') shiftX -= 30;
    if (dir == 'right') shiftX += 30;

    if (shiftY < -30) shiftY = -30;
    if (shiftY > 30) shiftY = 30;
    if (shiftX < -30) shiftX = -30;
    if (shiftX > 30) shiftX = 30;

    plant.updateSprite('update_shift', {
        x: shiftX,
        y: shiftY
    });
}

Editor.Brush.prototype.work = function() {
    var wall;
    var plant;

    if (this.cell != null && this.editor.mode == 'edit') {
        //var tagsCellFreeBlock = ['wall_normal', 'spike', 'fish', 'block'];

        if (this.type == 'decoration_back_wall') {
            wall = this.cell.getObjectByFilter(Util.filterDecorationWallBack);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeDB);

            if (this.mode == 'build' && isCellFree) new Decoration(this.cell, Util.getDecorationInfoWallBack());
            else if (this.mode == 'destroy' && wall != null) wall.destroy();
        }

        if (this.type == 'decoration_back_plants_v' || this.type == 'decoration_back_plants_h') {
            plant = this.cell.getObjectByFilter(Util.filterDecorationPlantBack);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeDB);

            var isWallLeft = this.cell.getNeighbor('left', Util.filterDecorationWallBack) != null;
            var isWallRight = this.cell.getNeighbor('right', Util.filterDecorationWallBack) != null;

            var o = (this.type == 'decoration_back_plants_v') ? 'v' : 'h';
            var count = (this.type == 'decoration_back_plants_v') ? parametrs.plants.countOfBackV : parametrs.plants.countOfBackH;
            var flipX = (game.input.keyboard.isDown(Phaser.Keyboard.ALT) && this.type == 'decoration_back_plants_h') ? true : false;
            if (this.type == 'decoration_back_plants_h' && isWallLeft && !isWallRight) flipX = true;
            var info = Util.getDecorationInfoPlant('back', o, Util.randomRangeInt(1, count), flipX);

            if (this.mode == 'build' && isCellFree) new Decoration(this.cell, info);
            else if (this.mode == 'destroy' && plant != null) plant.destroy();
        }

        if (this.type == 'decoration_normal_wall') {
            wall = this.cell.getObjectByFilter(Util.filterDecorationWallNormal);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeC);

            if (this.mode == 'build' && isCellFree) new Decoration(this.cell, Util.getDecorationInfoWallNormal());
            else if (this.mode == 'destroy' && wall != null) wall.destroy();
        }

        if (this.type == 'decoration_normal_plants_v' || this.type == 'decoration_normal_plants_h') {
            plant = this.cell.getObjectByFilter(Util.filterDecorationPlantNormal);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeDN);

            var isWallLeft = this.cell.getNeighbor('left', Util.filterDecorationWallNormal) != null;
            var isWallRight = this.cell.getNeighbor('right', Util.filterDecorationWallNormal) != null;

            var o = (this.type == 'decoration_normal_plants_v') ? 'v' : 'h';
            var count = (this.type == 'decoration_normal_plants_v') ? parametrs.plants.countOfBackV : parametrs.plants.countOfBackH;
            var flipX = (game.input.keyboard.isDown(Phaser.Keyboard.ALT) && this.type == 'decoration_normal_plants_h') ? true : false;
            if (this.type == 'decoration_normal_plants_h' && isWallLeft && !isWallRight) flipX = true;
            var info = Util.getDecorationInfoPlant('normal', o, Util.randomRangeInt(1, count), flipX);

            if (this.mode == 'build' && isCellFree) new Decoration(this.cell, info);
            else if (this.mode == 'destroy' && plant != null) plant.destroy();
        }

        if (this.type == 'spike') {
            var spike = this.cell.getObjectByFilter(Util.filterSpike);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeO);

            if (this.mode == 'build' && isCellFree) new Spike(this.cell);
            else if (this.mode == 'destroy' && spike != null) spike.destroy();
        }

        if (this.type == 'fish') {
            var fish = this.cell.getObjectByFilter(Util.filterFish);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeO);

            if (this.mode == 'build' && isCellFree) new Fish(this.cell);
            else if (this.mode == 'destroy' && fish != null) fish.destroy();
        }

        if (this.type == 'stairs') {
            var stairs = this.cell.getObjectByFilter(Util.filterStairs);
            var isCellFree = true;

            if (this.mode == 'build' && stairs == null && isCellFree) {
                if (this.field.stairs != null) this.field.stairs.destroy();
                new Stairs(this.cell);
            } else if (this.mode == 'destroy' && stairs != null) stairs.destroy();
        }

        if (this.type == 'block') {
            var block = this.cell.getObjectByFilter(Util.filterBlock);
            var info = Util.getBlockInfo('x1', true);
            var cells = this.cell.getAreaByMatrix(info.matrix);
            var isCellFree = this.isCanPlaceBlock(this.cell, info.matrix);

            if (this.mode == 'build' && block == null && isCellFree) new Block(this.cell, info);
            else if (this.mode == 'destroy' && block != null) block.destroy();
        }

        if (this.type == 'cat') {
            var cat = this.field.cat;
            var catSegment = this.cell.getObjectByFilter(Util.filterCatSegment);
            var isCellFree = this.isCellFree(this.cell, this.tagsCellFreeO);
            if (this.mode == 'build' && cat == null) new Cat(this.cell);
            else if (this.mode == 'build' && isCellFree && catSegment == null) {
                if (cat.segments.length == 1) {
                    var catHead = this.findCatSegment(this.cell, 'head');
                    if (catHead != null) new Cat.Segment(cat, this.cell, 'back');
                } else if (cat.segments.length > 1) {
                    var catBack = this.findCatSegment(this.cell, 'back');
                    if (catBack != null) {
                        var c = catBack.cell;
                        catBack.destroy();
                        new Cat.Segment(cat, c, 'body');
                        new Cat.Segment(cat, this.cell, 'back');
                    }
                }
            } else if (this.mode == 'destroy' && catSegment != null && catSegment.kind != 'head') {
                var prev = catSegment.prev;

                var segment = catSegment;
                while (segment != null) {
                    var s = segment.next;
                    segment.destroy();
                    segment = s;
                }

                if (prev != null && prev.kind != 'head') {
                    var c = prev.cell;
                    prev.destroy();
                    new Cat.Segment(cat, c, 'back');
                }

                cat.updateSegmentsJoints();
            } else if (this.mode == 'destroy' && catSegment != null && catSegment.kind == 'head') cat.destroy();
        }
    }
};

Editor.Brush.prototype.findCatSegment = function(cell, kind) {
    var cells = cell.getNeighbors();
    for (var i = 0; i < cells.length; i++) {
        if (cells[i] != null) {
            var catSegment = cells[i].getObjectByFilter(Util.filterCatSegment);
            if (catSegment != null && catSegment.kind == kind) return catSegment;
        }
    }

    return null;
}

Editor.Brush.prototype.isCanPlaceBlock = function(cell, matrix) {
    var cells = cell.getAreaByMatrix(matrix);

    for (var i = 0; i < cells.length; i++) {
        if (!this.isCellFree(cells[i], this.tagsCellFreeO)) {
            return false;
        }
    }

    return true;
};

Editor.Brush.prototype.isCellFree = function(cell, tags) {
    var filters = [];

    if (tags.indexOf('wall_back') != -1) filters.push(Util.filterDecorationWallBack);
    if (tags.indexOf('wall_normal') != -1) filters.push(Util.filterDecorationWallNormal);
    if (tags.indexOf('plant_back') != -1) filters.push(Util.filterDecorationPlantBack);
    if (tags.indexOf('plant_normal') != -1) filters.push(Util.filterDecorationPlantNormal);
    if (tags.indexOf('spike') != -1) filters.push(Util.filterSpike);
    if (tags.indexOf('fish') != -1) filters.push(Util.filterFish);
    if (tags.indexOf('block') != -1) filters.push(Util.filterBlock);
    if (tags.indexOf('cat_segment') != -1) filters.push(Util.filterCatSegment);

    for (var i = 0; i < filters.length; i++) {
        if (cell.getObjectByFilter(filters[i]) != null) return false;
    }

    return true;
};

Editor.ButtonItem = function(editor, item, i, j) {
    Phaser.Group.call(this, game);


    this.editor = editor;
    this.item = item;
    this.i = i;
    this.j = j;

    this.isSelected = false;

    this.editor.layerGui.add(this);
    this.y = 380 + 60 * j;
    this.x = -325 + 60 * i;

    this.bg = game.add.sprite(0, 0, 'texture_atlas', 'editor_button_item_bg');
    this.add(this.bg);
    this.bg.anchor.setTo(0.5);

    this.bgSelected = game.add.sprite(0, 0, 'texture_atlas', 'editor_button_item_bg_selected');
    this.add(this.bgSelected);
    this.bgSelected.anchor.setTo(0.5);
    this.bgSelected.visible = false;

    this.bg.inputEnabled = true;
    this.bg.input.useHandCursor = true;
    this.bg.events.onInputDown.add(this.onInputDown, this);

    this.iconKey = '';
    if (this.item == 'decoration_back_wall') this.iconKey = 'wall_back_0000';
    if (this.item == 'decoration_back_plants_v') this.iconKey = 'plants_back_v_3';
    if (this.item == 'decoration_back_plants_h') this.iconKey = 'plants_back_h_3';
    if (this.item == 'decoration_normal_wall') this.iconKey = 'wall_normal_0000';
    if (this.item == 'decoration_normal_plants_v') this.iconKey = 'plants_normal_v_3';
    if (this.item == 'decoration_normal_plants_h') this.iconKey = 'plants_normal_h_3';
    if (this.item == 'spike') this.iconKey = 'spike';
    if (this.item == 'fish') this.iconKey = 'fish';
    if (this.item == 'stairs') this.iconKey = 'stairs_section';
    if (this.item == 'block') this.iconKey = 'block_x1';
    if (this.item == 'cat') this.iconKey = 'cat_head';
    if (this.item == 'export') this.iconKey = 'editor_button_item_export';
    if (this.item == 'import') this.iconKey = 'editor_button_item_import';
    if (this.item == 'test') this.iconKey = 'editor_button_item_play';
    if (this.item == 'restart') this.iconKey = 'editor_button_item_restart';

    this.icon = game.add.sprite(0, 0, 'texture_atlas', this.iconKey);
    this.add(this.icon);
    this.icon.anchor.setTo(0.5);

    this.icon2 = null;
    if (this.item == 'test') {
        this.icon2 = game.add.sprite(0, 0, 'texture_atlas', 'editor_button_item_exit');
        this.add(this.icon2);
        this.icon2.anchor.setTo(0.5);
        this.icon2.visible = false;
    }

    var sK = 45 / this.icon.height;
    if (45 / this.icon.width < sK) sK = 45 / this.icon.width;
    this.icon.scale.x = this.icon.scale.y = sK;
};
Editor.ButtonItem.prototype = Object.create(Phaser.Group.prototype);
Editor.ButtonItem.prototype.constructor = Editor.ButtonItem;

Editor.ButtonItem.prototype.setSelected = function(value) {
    this.isSelected = value;

    if (this.isSelected) this.bgSelected.visible = true;
    else this.bgSelected.visible = false;

    if (this.isSelected) {
        if (this.item == 'export') {
            var data = this.editor.field.export();
            //prompt('You level-string: ', data);
            var newWin = window.open("about:blank", "hello", "width=200,height=200");
            newWin.document.write(data);
        }
        if (this.item == 'import') {
            var data = prompt('Please enter level-string', '');
            if (data != null) this.editor.field.import(data);
        }
        if (this.item == 'test') {
            this.editor.setMode('switch');
            if (this.editor.mode == 'edit') {
                this.icon2.visible = false;
                this.icon.visible = true;
            } else if (this.editor.mode == 'test') {
                this.icon.visible = false;
                this.icon2.visible = true;
            }
        }
        if (this.item == 'restart') this.editor.do('restart');

        this.editor.brush.type = this.item;
    }
};

Editor.ButtonItem.prototype.onInputDown = function(target) {
    this.editor.do('click_on_button_item', this);
};