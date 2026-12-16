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

test('ignore short GPX segments when aligning heart rates', function(t) {
    var short = '<trkseg><trkpt lat="1" lon="2"/></trkseg>',
        plain = '<trkseg><trkpt lat="2" lon="3"/><trkpt lat="3" lon="4"/></trkseg>',
        measured = '<trkseg><trkpt lat="4" lon="5"><extensions><hr>90</hr></extensions></trkpt>' +
            '<trkpt lat="5" lon="6"/></trkseg>',
        doc = toDOM('<gpx><trk>' + short + plain + measured + short + '</trk></gpx>'),
        feature = tj.gpx(doc).features[0];

    t.equal(feature.geometry.coordinates.length, 2);
    t.deepEqual(feature.properties.heartRates, [[null, null], [90, null]]);
    t.end();
});
