const path = require('path');
const { Op, Sequelize } = require('sequelize');
const models = require(path.resolve(__dirname, '..', 'models'));

async function dedupe() {
    const { ThongBao } = models;
    try {
        console.log('Scanning for duplicate notifications...');
        // Find groups with count > 1
        const duplicates = await ThongBao.findAll({
            attributes: [
                'manguoidung', 'loai', 'maentitylienquan', [Sequelize.fn('COUNT', Sequelize.col('MaThongBao')), 'cnt']
            ],
            group: ['manguoidung', 'loai', 'maentitylienquan'],
            having: Sequelize.literal('COUNT("MaThongBao") > 1')
        });

        console.log('Found', duplicates.length, 'duplicate groups');
        for (const g of duplicates) {
            const user = g.get('manguoidung');
            const loai = g.get('loai');
            const entity = g.get('maentitylienquan');
            console.log('Processing group', { user, loai, entity });
            // Fetch all rows for this group ordered by ngaytao desc (keep newest)
            const rows = await ThongBao.findAll({ where: { manguoidung: user, loai: loai, maentitylienquan: entity }, order: [['ngaytao', 'DESC']] });
            if (rows.length <= 1) continue;
            // Keep the first (newest), delete others
            const keep = rows[0];
            const toDelete = rows.slice(1);
            for (const r of toDelete) {
                try {
                    await r.destroy();
                    console.log('Deleted duplicate', r.MaThongBao || r.mathongbao);
                } catch (e) {
                    console.error('Failed deleting duplicate', r && (r.MaThongBao || r.mathongbao), e);
                }
            }
            console.log('Kept', keep.MaThongBao || keep.mathongbao);
        }
        console.log('Dedupe complete');
        process.exit(0);
    } catch (e) {
        console.error('Dedupe failed', e);
        process.exit(1);
    }
}

dedupe();
