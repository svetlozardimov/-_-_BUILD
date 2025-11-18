
import React, { useRef } from 'react';
import Card, { CardHeader, CardContent } from './common/Card';
import Input from './common/Input';
import Select from './common/Select';
import Checkbox from './common/Checkbox';
import Button from './common/Button';
import { FormState } from '../types';
import { constructionTypes } from '../constants';
import { SaveIcon, FolderOpenIcon, TrashIcon, TableIcon } from './icons';


interface SidebarProps {
  formState: FormState;
  onInputChange: (id: keyof FormState, value: string | number | boolean) => void;
  onReset: () => void;
  onSave: () => void;
  onFileLoad: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenPriceTable: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ formState, onInputChange, onReset, onSave, onFileLoad, onOpenPriceTable }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedType = constructionTypes[formState.projectType];
  const category = formState.projectType.split('.')[0];
  const isCraneEligible = category === 'V' || category === 'VI';
  const showCoefficients = selectedType && category !== 'I' && category !== 'VII';

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>Проект</CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Име на обект"
            id="objectName"
            type="text"
            placeholder="напр. Еднофамилна къща в..."
            value={formState.objectName}
            onChange={(e) => onInputChange('objectName', e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button onClick={onSave} Icon={SaveIcon} variant="secondary">Запази</Button>
            <Button onClick={() => fileInputRef.current?.click()} Icon={FolderOpenIcon} variant="secondary">Отвори</Button>
            <Button onClick={onReset} Icon={TrashIcon} variant="danger" className="col-span-2">Изчисти</Button>
            <input type="file" id="loadInput" ref={fileInputRef} accept=".json" className="hidden" onChange={onFileLoad} />
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>Настройки</CardHeader>
        <CardContent className="space-y-4">
            <Button onClick={onOpenPriceTable} Icon={TableIcon} className="w-full" variant="secondary">Отвори таблица с цени</Button>
            <Select
                label="Валута"
                id="currencyDisplay"
                value={formState.currencyDisplay}
                onChange={(e) => onInputChange('currencyDisplay', e.target.value)}
            >
                <option value="eur">в евро (€)</option>
                <option value="bgn">в лева (лв.)</option>
                <option value="both">в лева и евро</option>
            </Select>
        </CardContent>
      </Card>

      {showCoefficients && (
        <Card>
          <CardHeader>Допълнителни коефициенти</CardHeader>
          <CardContent className="space-y-4">
            {isCraneEligible && (
              <Checkbox
                id="hasCrane"
                label="Хале с кран (+1.00 €/м²)"
                checked={formState.hasCrane}
                onChange={(e) => onInputChange('hasCrane', e.target.checked)}
              />
            )}
            <Checkbox
              id="hasComplexity"
              label="Сложна геометрия/терен"
              checked={formState.hasComplexity}
              onChange={(e) => onInputChange('hasComplexity', e.target.checked)}
            />
            {formState.hasComplexity && (
               <Input
                    label="Процент оскъпяване (+%)"
                    id="complexityPercentage"
                    type="number"
                    min="0" max="100"
                    placeholder="напр. 15"
                    value={formState.complexityPercentage > 0 ? formState.complexityPercentage : ''}
                    onChange={(e) => onInputChange('complexityPercentage', e.target.valueAsNumber || 0)}
                />
            )}
             <Checkbox
              id="isAccelerated"
              label="Ускорено проектиране (+50%)"
              checked={formState.isAccelerated}
              onChange={(e) => onInputChange('isAccelerated', e.target.checked)}
            />
            <Checkbox
              id="includeSupervision"
              label="Авторски надзор (+15%)"
              checked={formState.includeSupervision}
              onChange={(e) => onInputChange('includeSupervision', e.target.checked)}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Sidebar;
