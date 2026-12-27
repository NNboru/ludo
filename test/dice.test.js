const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

// Load the browser script without a page or audio playback.
const game = {
    document: { getElementsByClassName: () => [], querySelectorAll: () => [] },
    Audio: class {},
    addEventListener() {},
};
for (const id of ['dlgstart', 'butstart', 'butre1', 'butre2', 'butcancel', 'iconre',
                  'divfull', 'bdy', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6']) {
    game[id] = { style: {} };
}
vm.runInNewContext(readFileSync(join(__dirname, '../ludo.js'), 'utf8'), game);

function weight(positions, chance, notSixCnt = 0, sixCnt = 0) {
    game.obj = positions.map(indices => ({
        goti: indices.map(ind => ({ dataset: { ind: String(ind) } })),
        notSixCnt, sixCnt,
    }));
    game.chance = chance;
    return game.calProbOfSix();
}

test('the six has unit weight at a tie and linear adjustments on either side', () => {
    const players = [[0, 0, 0, 0], [5, 5, 5, 5], [10, 10, 10, 10]];
    assert.ok(Math.abs(weight(players, 0) - 2.4) < 1e-12);
    assert.equal(weight(players, 1), 1);
    assert.ok(Math.abs(weight(players, 2) - .82) < 1e-12);
});

test('a large lead cannot give the six a negative weight or cancel the miss bonus', () => {
    // Three finished pieces count for 56 each. The other players are still at start.
    const start = [-1, -1, -1, -1];
    const players = [[55], start, start, start];
    assert.equal(weight(players, 0), 0);
    assert.equal(weight(players, 0, 1), .125);
});

test('consecutive sixes still halve and then remove the weight', () => {
    const players = [[0, 0, 0, 0], [10, 10, 10, 10]];
    assert.ok(Math.abs(weight(players, 0, 0, 1) - 1.2) < 1e-12);
    assert.equal(weight(players, 0, 0, 2), 0);
});
