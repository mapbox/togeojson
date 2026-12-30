var test = require('tape').test,
    assert = require('assert'),
    glob = require('glob'),
    fs = require('fs'),
    tj = require('../');

if (!process.browser) {
    var xmldom = require('@xmldom/xmldom');
}

function kmlFixtureEqual(t, file) {
    if (process.env.UPDATE) {
        var output = tj.kml(toDOM(fs.readFileSync(file)));
        fs.writeFileSync(file + '.geojson', JSON.stringify(output, null, 4));
    }
    t.equal(
        JSON.stringify(tj.kml(toDOM(fs.readFileSync(file))), null, 4),
        fs.readFileSync(file + '.geojson', 'utf8'),
        file);
}

function gpxFixtureEqual(t, file) {
    if (process.env.UPDATE) {
        var output = tj.gpx(toDOM(fs.readFileSync(file)));
        fs.writeFileSync(file + '.geojson', JSON.stringify(output, null, 4));
    }

    t.deepEqual(
        tj.gpx(toDOM(fs.readFileSync(file, 'utf8'))),
        JSON.parse(fs.readFileSync(file + '.geojson', 'utf8')),
        file);
}

test('KML', function(t) {
    glob.sync('test/data/*.kml').forEach(function(file) {
        kmlFixtureEqual(t, file);
    });
    t.end();
});

test('GPX', function(t) {
    glob.sync('test/data/*.gpx').forEach(function(file) {
        gpxFixtureEqual(t, file);
    });
    t.end();
});

function toDOM(_) {
    if (typeof DOMParser === 'undefined') {
        return (new xmldom.DOMParser()).parseFromString(_.toString());
    } else {
        return (new DOMParser()).parseFromString(_, 'text/xml');
    }
}

test('GPX timestamps stay aligned with retained points and segments', function(t) {
    var time = '2024-01-01T12:00:00Z',
        a = '<trkpt lat="1" lon="2"/>',
        b = '<trkpt lat="3" lon="4"><time>' + time + '</time></trkpt>';
    function segment(points) {
        return '<trkseg>' + points + '</trkseg>';
    }
    function track(segments) {
        return tj.gpx(toDOM('<gpx><trk>' + segments + '</trk></gpx>')).features[0];
    }
    t.deepEqual(track(segment(a + b + a)).properties.coordTimes, [null, time, null]);
    var multi = track(segment(a + a) + segment(b) + segment(b + a) + segment(a + a));
    t.equal(multi.geometry.coordinates.length, 3);
    t.deepEqual(multi.properties.coordTimes, [[null, null], [time, null], [null, null]]);
    t.notOk('coordTimes' in track(segment(a + a)).properties);
    t.end();
});
