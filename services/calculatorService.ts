
import { Inputs, CalculationResult } from '../types';
import { NEW_BUILDING_PRICES, PLAN_PRICES, BUILDING_TYPE_MAP, DESIGN_PHASE_MAP } from '../constants';

export function calculate(inputs: Inputs): CalculationResult {
    let newBuildingPrice = 0, pupPrice = 0, hourlyPrice = 0;
    let log: string[] = [];
    let hintMessages: string[] = [];

    if (inputs.toggleNewBuildings) {
        const isComplete = inputs.buildingType !== "0" && inputs.area > 0 && inputs.phase !== 0;
        if (isComplete) {
            const prices = NEW_BUILDING_PRICES[inputs.buildingType];
            const minArea = parseFloat(Object.keys(prices.min)[0]);
            if (inputs.area <= minArea) {
                newBuildingPrice = prices.min[minArea][inputs.phase - 1];
                log.push(`Нови сгради (${BUILDING_TYPE_MAP[inputs.buildingType]}, ${DESIGN_PHASE_MAP[String(inputs.phase)]}): ${newBuildingPrice.toFixed(2)} лв. (мин. цена)`);
            } else {
                const areaRanges = Object.keys(prices.per_sqm).map(Number).sort((a, b) => a - b);
                let rate = prices.per_sqm["Infinity"][inputs.phase - 1];
                for (const range of areaRanges) {
                    if (inputs.area <= range) { rate = prices.per_sqm[String(range)][inputs.phase - 1]; break; }
                }
                newBuildingPrice = inputs.area * rate;
                log.push(`Нови сгради (${BUILDING_TYPE_MAP[inputs.buildingType]}, ${DESIGN_PHASE_MAP[String(inputs.phase)]}): ${inputs.area} м² * ${rate.toFixed(2)} лв./м² = ${newBuildingPrice.toFixed(2)} лв.`);
            }
        } else {
            hintMessages.push("Попълнете вид, РЗП и фаза за 'Нови сгради'.");
        }
    }

    if (inputs.toggleDevelopmentPlans) {
        const isComplete = inputs.planType !== "0" && inputs.plotCount > 0 && inputs.plotArea !== "0";
        if (isComplete) {
            let plotCountCategory;
            if (inputs.plotCount === 1) plotCountCategory = 1;
            else if (inputs.plotCount >= 2 && inputs.plotCount <= 4) plotCountCategory = 2;
            else plotCountCategory = 3;
            
            const pricePerPlot = PLAN_PRICES[inputs.planType][plotCountCategory][Number(inputs.plotArea) - 1];
            pupPrice = pricePerPlot * inputs.plotCount;
            log.push(`ПУП (${inputs.plotCount} бр.): ${inputs.plotCount} * ${pricePerPlot.toFixed(2)} лв./бр. = ${pupPrice.toFixed(2)} лв.`);
        } else {
            hintMessages.push("Попълнете вид ПУП, брой и площ на имотите.");
        }
    }

    if (inputs.toggleHourlyRate) {
        const isComplete = parseFloat(inputs.designerType) > 0 && inputs.hours > 0;
        if (isComplete) {
            const rate = parseFloat(inputs.designerType);
            hourlyPrice = rate * inputs.hours;
            log.push(`Часова ставка: ${inputs.hours} ч. * ${(rate).toFixed(2)} лв./ч. = ${hourlyPrice.toFixed(2)} лв.`);
        } else {
            hintMessages.push("Попълнете тип проектант и часове.");
        }
    }

    const totalBasePrice = newBuildingPrice + pupPrice + hourlyPrice;
    if (totalBasePrice === 0 && hintMessages.length > 0) {
        return { hintMessages, log: [], currentTotal: 0 };
    }
    
    let adjustedBuildingPrice = newBuildingPrice;
    let adjustedPupPrice = pupPrice;
    
    const buildingsBaseForCoef = newBuildingPrice;
    let buildingCoefLog: string[] = [];

    // Additive coefficients for buildings
    if (inputs.difficultyPercent !== 0 && buildingsBaseForCoef > 0) {
        const difficultyAddition = buildingsBaseForCoef * (inputs.difficultyPercent / 100);
        adjustedBuildingPrice += difficultyAddition;
        let logMsg = `+ Трудност (${inputs.difficultyPercent > 0 ? '+' : ''}${inputs.difficultyPercent}%): ${difficultyAddition.toFixed(2)} лв.`;
        if (inputs.difficultyNotes) logMsg += ` (${inputs.difficultyNotes})`;
        buildingCoefLog.push(logMsg);
    }
    
    if (inputs.coefVariant && buildingsBaseForCoef > 0) { 
        const variantAddition = buildingsBaseForCoef * 0.5; 
        adjustedBuildingPrice += variantAddition; 
        buildingCoefLog.push(`+ Доп. вариант: +${variantAddition.toFixed(2)} лв.`); 
    }
    
    if (inputs.repetitions > 1 && buildingsBaseForCoef > 0) {
        const extraUnits = inputs.repetitions - 1;
        const coef = inputs.repetitions >= 6 ? 0.4 : 0.5;
        const repetitionAddition = extraUnits * buildingsBaseForCoef * coef;
        adjustedBuildingPrice += repetitionAddition;
        buildingCoefLog.push(`+ ${extraUnits} Повторения (x${coef}): +${repetitionAddition.toFixed(2)} лв.`);
    }

    // Multiplicative coefficients for buildings (reconstruction)
    const reconstructionCheckboxes = [
        { checked: inputs.coefReconstructionExisting, text: 'Реконструкция (с налична док.)', value: 1.5 },
        { checked: inputs.coefReconstructionMissing, text: 'Реконструкция (без налична док.)', value: 2.0 },
    ];

    reconstructionCheckboxes.forEach(cb => {
        if (cb.checked && newBuildingPrice > 0) {
            const priceBeforeMult = adjustedBuildingPrice;
            adjustedBuildingPrice *= cb.value;
            buildingCoefLog.push(`* ${cb.text}: ${priceBeforeMult.toFixed(2)} лв. * ${cb.value} = ${adjustedBuildingPrice.toFixed(2)} лв.`);
        }
    });

    let pupCoefLog: string[] = [];

    // Accelerated design coefficient for both buildings and PUP
    if (inputs.coefAccelerated) {
        if (newBuildingPrice > 0) {
            const priceBeforeMult = adjustedBuildingPrice;
            adjustedBuildingPrice *= 1.5;
            buildingCoefLog.push(`* Ускорено проектиране: ${priceBeforeMult.toFixed(2)} лв. * 1.5 = ${adjustedBuildingPrice.toFixed(2)} лв.`);
        }
        if (pupPrice > 0) {
            const priceBeforeMult = adjustedPupPrice;
            adjustedPupPrice *= 1.5;
            pupCoefLog.push(`* Ускорено проектиране: ${priceBeforeMult.toFixed(2)} лв. * 1.5 = ${adjustedPupPrice.toFixed(2)} лв.`);
        }
    }

    if (buildingCoefLog.length > 0) {
        log.push(`<b>Коефициенти (приложени към 'Нови сгради'):</b>\n${buildingCoefLog.join('\n')}`);
    }

    if (pupCoefLog.length > 0) {
        log.push(`<b>Коефициенти (приложени към 'ПУП'):</b>\n${pupCoefLog.join('\n')}`);
    }

    const finalTotal = adjustedBuildingPrice + adjustedPupPrice + hourlyPrice;
    const summaryParts = [];
    if (adjustedBuildingPrice > 0) summaryParts.push(`${adjustedBuildingPrice.toFixed(2)} лв. (Сгради)`);
    if (adjustedPupPrice > 0) summaryParts.push(`${adjustedPupPrice.toFixed(2)} лв. (ПУП)`);
    if (hourlyPrice > 0) summaryParts.push(`${hourlyPrice.toFixed(2)} лв. (Часова ст.)`);

    if (summaryParts.length > 1) {
        log.push(`<b>ОБЩО = ${summaryParts.join(' + ')} = ${finalTotal.toFixed(2)} лв.</b>`);
    }

    return { hintMessages, log, currentTotal: finalTotal };
}
