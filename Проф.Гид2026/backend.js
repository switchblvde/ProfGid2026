// backend.js
export class ProfessionAPI {
    constructor(professionsData) {
        this.professions = professionsData;
    }

    getAllProfessions() {
        return this.professions;
    }

    getProfessionById(id) {
        return this.professions.find(p => p.id === id) || null;
    }

    parseMinSalary(salaryStr) {
        let numbers = salaryStr.match(/(\d+[\s]?\d*)/g);
        if (numbers && numbers.length) {
            let firstNum = parseInt(numbers[0].replace(/\s/g, ''));
            return isNaN(firstNum) ? 0 : firstNum;
        }
        return 0;
    }

    filterProfessions(filters) {
        const { sphere, search, salaryFrom, salaryTo, starsFilter } = filters;
        return this.professions.filter(prof => {
            if (sphere !== "all" && prof.sphere !== sphere) return false;
            if (search && !prof.title.toLowerCase().includes(search.toLowerCase()) &&
                !prof.shortDesc.toLowerCase().includes(search.toLowerCase())) return false;
            let minSal = this.parseMinSalary(prof.salaryRange);
            if (salaryFrom && minSal < salaryFrom) return false;
            if (salaryTo && minSal > salaryTo) return false;
            let demandFloor = Math.floor(prof.demand);
            if (starsFilter === "5" && demandFloor < 5) return false;
            if (starsFilter === "4" && demandFloor < 4) return false;
            if (starsFilter === "3" && demandFloor < 3) return false;
            return true;
        });
    }

    getUniqueSpheres() {
        return [...new Set(this.professions.map(p => p.sphere))];
    }

    getProfessionsForCompare(ids) {
        return this.professions.filter(p => ids.includes(p.id));
    }

    getStatistics() {
        const total = this.professions.length;
        const bySphere = {};
        let totalSalary = 0;
        this.professions.forEach(prof => {
            bySphere[prof.sphere] = (bySphere[prof.sphere] || 0) + 1;
            totalSalary += this.parseMinSalary(prof.salaryRange);
        });
        return {
            total,
            bySphere,
            averageSalary: Math.round(totalSalary / total)
        };
    }
}