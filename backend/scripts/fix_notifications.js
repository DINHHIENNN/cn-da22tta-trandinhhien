const { Op } = require('sequelize');
const path = require('path');
// Load models from backend root
const models = require(path.resolve(__dirname, '..', 'models'));

async function fix() {
    const { ThongBao, BaiHoc, KhoaHoc } = models;
    try {
        console.log('Searching ThongBao rows with /lessons/ path...');
        const rows = await ThongBao.findAll({ where: { duongdan: { [Op.like]: '/lessons/%' } } });
        console.log('Found', rows.length, 'rows to examine');
        for (const r of rows) {
            try {
                const duongdan = r.duongdan || r.DuongDan || '';
                const m = String(duongdan).match(/^\/lessons\/([^\/\?]+)/i);
                if (!m) continue;
                const mabaihoc = m[1];
                const lesson = await BaiHoc.findByPk(mabaihoc, { include: [{ model: KhoaHoc, as: 'KhoaHoc' }] });
                if (lesson && lesson.KhoaHoc) {
                    const makhoahoc = lesson.KhoaHoc.MaKhoaHoc || lesson.KhoaHoc.makhoahoc || null;
                    if (makhoahoc) {
                        const newPath = `/courses/${makhoahoc}/lessons/${mabaihoc}`;
                        r.duongdan = newPath;
                        await r.save();
                        console.log('Updated ThongBao', r.MaThongBao || r.mathongbao, '->', newPath);
                    }
                }
            } catch (e) { console.error('Error processing row', r && (r.MaThongBao || r.mathongbao), e); }
        }

        console.log('Searching teacher lesson paths missing /assignments suffix...');
        const teacherRows = await ThongBao.findAll({ where: { duongdan: { [Op.like]: '/teacher/courses/%/lessons/%' } } });
        for (const r of teacherRows) {
            try {
                const duongdan = r.duongdan || '';
                // If it already contains /assignments, skip
                if (/\/assignments(\/|$)/i.test(duongdan)) continue;
                const m = String(duongdan).match(/^\/teacher\/courses\/([^\/]+)\/lessons\/([^\/\?]+)/i);
                if (!m) continue;
                const makhoahoc = m[1], mabaihoc = m[2];
                const newPath = `/teacher/courses/${makhoahoc}/lessons/${mabaihoc}/assignments`;
                r.duongdan = newPath;
                await r.save();
                console.log('Updated teacher ThongBao', r.MaThongBao || r.mathongbao, '->', newPath);
            } catch (e) { console.error('Error processing teacher row', r && (r.MaThongBao || r.mathongbao), e); }
        }

        console.log('Done.');
        process.exit(0);
    } catch (e) {
        console.error('Script failed', e);
        process.exit(1);
    }
}

fix();
