var Parametrs = function(w, h, mW, mH, fps) {
    this.width = w;
    this.height = h;
    this.maxWidth = mW;
    this.maxHeight = mH;
    this.fps = fps;

    this.innerWidth = 0;
    this.innerHeight = 0;

    this.gameWidth = this.width;
    this.gameHeight = this.height;

    this.cellSize = 60;

    this.plants = {};
    this.plants.countOfBackV = 6;
    this.plants.countOfBackH = 7;

    this.audioMode = 'on';

    this.fSSB = 9;
    this.fSSS = 4;

    this.timeDelayShowScreen = 6 / 30 * 1000;

    this.isTutorialComplete = false;
};

var parametrs = new Parametrs(540, 960, 720, 960, 60);

var lastW = 0;
var lastH = 0;

var t1;
var t2;

var game;

var startGame = function() {
    game = new Phaser.Game('100', '100', Phaser.AUTO, 'game');

    game.state.add('boot', stateBoot);
    game.state.add('load', stateLoad);
    game.state.add('app', App);

    game.state.start('boot');

    //game.scale.forcePortrait = true;
};

//startGame();
//============================================================================================================//
function setupGame() {
    game.scale.scaleMode = Phaser.ScaleManager.USER_SCALE;
    game.scale.pageAlignHorizontally = true;
    game.scale.pageAlignVertically = true;
    game.stage.backgroundColor = '#CCCCCC';
    game.world.setBounds(0, 0, parametrs.maxWidth, parametrs.maxHeight);

    game.scale.setResizeCallback(function() {
        var w = window.innerWidth;
        var h = window.innerHeight;

        if (w != parametrs.innerWidth || h != parametrs.innerHeight) resize();
    });

    game.scale.onOrientationChange.add(function(scale, prevOrientation, wasIncorrect) {
        //console.log(game.scale.screenOrientation);
        resize();
    });

    game.scale.onSizeChange.add(function() {
        // console.log(game.scale.width, game.scale.height);
        // console.log(game.width, game.height);
    }, this);

    window.addEventListener('scroll', function() {
        // Do not scroll when keyboard is visible 
        if (document.activeElement === document.body && window.scrollY > 0) {
            document.body.scrollTop = 0;
        }
    }, true);
}


// function resize()
// {
//     var w = window.innerWidth;
//     var h = window.innerHeight;

//     var orientation = 'v';

//     // if(w > h)
//     // {
//     //     orientation = 'h';
//     //     //var t = w;
//     //    // w = h;
//     //     //h = t;
//     // }

//     // if(!game.scale.isPortrait) 
//     // {
//     //     game.scale.setGameSize(w, h);

//     //     game.scale.setGameSize(w, h);

//     //     if(mainContainer != null)
//     //     {
//     //         mainContainer.scale.x = mainContainer.scale.y = h / parametrs.height;
//     //         //mainContainer.x = (w - (h * 540 / 960)) / 2;
//     //         mainContainer.x = w / 2;
//     //         mainContainer.y = h / 2;
//     //         mainContainer.angle = 90;
//     //     }

//     //     return;
//     // }

//     //console.log('z');

//     parametrs.innerWidth = w;
//     parametrs.innerHeight = h;

//     var windowSizeRatio = w / h;
//     var maxSizeRatio = parametrs.maxWidth / parametrs.maxHeight;
//     var minSizeRatio = parametrs.width / parametrs.height;

//     if(windowSizeRatio >= maxSizeRatio)
//     {
//         w = parametrs.maxWidth;
//         w = h * (w / parametrs.height);
//     }

//     game.scale.setGameSize(w, h);

//     setGameSize(w, h);

//     if(orientation == 'v' && mainContainer != null && mainContainer.angle != 0) mainContainer.angle = 0;
//     if(orientation == 'h' && mainContainer != null && mainContainer.angle != 90) mainContainer.angle = 90;
// };

// function setGameSize(w, h)
// {
//     if(mainContainer != null)
//     {
//         mainContainer.scale.x = mainContainer.scale.y = h / parametrs.height;
//         //mainContainer.x = (w - (h * 540 / 960)) / 2;
//         mainContainer.x = w / 2;
//         mainContainer.y = h / 2;
//     }

//     if(App.getInstance() != null) App.getInstance().updateResize();
// }

function resize() {
    /*var h = window.innerHeight;
    var w = h * parametrs.screenHRatio;

    game.scale.setupScale(w, h);
    game.canvas.width = parametrs.width;
    game.canvas.height = parametrs.height;*/

    var orientation = 'v';

    var w = window.innerWidth;
    var h = window.innerHeight;
    //// console.log(w, h, parametrs.innerWidth, parametrs.innerHeight);
    parametrs.innerWidth = w;
    parametrs.innerHeight = h;

    //console.log(game.device.desktop);
    if (w > h && !game.device.desktop) {
        orientation = 'h';

        var t = w;
        w = h;
        h = t;
    }

    var windowSizeRatio = w / h;
    var maxSizeRatio = parametrs.maxWidth / parametrs.maxHeight;
    var minSizeRatio = parametrs.width / parametrs.height;


    if (windowSizeRatio >= maxSizeRatio) {
        w = parametrs.maxWidth;
        w = h * (w / parametrs.height);
    }

    //game.canvas.width = 740;
    //game.canvas.height = parametrs.height;
    //if(game.width != w || game.height != h || w != parametrs.innerWidth || h != parametrs.innerHeight)
    //{
    //parametrs.innerWidth = w;
    //parametrs.innerHeight = h;

    var cW = w;
    var cH = h;
    var a = (orientation == 'v') ? 0 : 90;

    if (orientation == 'h') {
        cW = h;
        cH = w;
    }

    game.scale.setGameSize(cW, cH);

    if (mainContainer != null) {
        mainContainer.scale.x = mainContainer.scale.y = h / parametrs.height;
        //mainContainer.x = (w - (h * 540 / 960)) / 2;
        mainContainer.x = game.width / 2;
        mainContainer.y = game.height / 2;
        mainContainer.angle = a;
    }

    game.scale.pageAlignHorizontally = false;
    game.scale.pageAlignVertically = false;
    game.scale.pageAlignHorizontally = true;
    game.scale.pageAlignVertically = true;

    // 布局完成后显示游戏容器（检查 canvas 尺寸已稳定）
    var gameContainer = document.getElementById('game');
    var canvas = gameContainer ? gameContainer.querySelector('canvas') : null;
    if (gameContainer && canvas && !gameContainer.classList.contains('ready')) {
        var canvasWidth = canvas.getBoundingClientRect().width;
        // 只有当 canvas 宽度小于视口宽度的 95% 时才显示（说明布局已完成）
        if (canvasWidth < window.innerWidth * 0.95) {
            gameContainer.classList.add('ready');
        }
    }

    //console.log(game.canvas);

    if (orientation == 'h') {
        if (App.getInstance() != null) App.getInstance().setHelpScreen('rotate', 'show');
    } else if (orientation == 'v') {
        if (App.getInstance() != null && parametrs.orientation != '' && parametrs.orientation != 'v') App.getInstance().setHelpScreen('rotate', 'hide');
    }

    parametrs.orientation = orientation;

    if (App.getInstance() != null) App.getInstance().updateResize();
}