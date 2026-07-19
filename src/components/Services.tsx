import React from 'react';
import { Award, Briefcase, Layers } from 'lucide-react';
import { ServiceItem, ExpertiseItem, ServiceProcessItem } from '../types';

interface ServicesProps {
  onNavigate: (section: string) => void;
  services?: ServiceItem[];
  expertise?: ExpertiseItem[];
  processes?: ServiceProcessItem[];
}

export default function Services({ onNavigate, services = [], expertise = [], processes = [] }: ServicesProps) {
  return (
    <div className="bg-stone-50 py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 space-y-20">
        
        {/* Header */}
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 tracking-tight mt-2">
            세무 서비스 및 업무분야
          </h2>
          <div className="h-0.5 w-10 bg-stone-800 mt-3" />
        </div>

        {/* Section A: 세무회계 정아의 전문성 */}
        {expertise.length > 0 && (
          <div className="space-y-8">
            <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3">
              <Award className="h-5 w-5 text-[#142d54]" />
              <h3 className="text-lg font-serif font-semibold text-stone-900">
                세무회계 정아의 전문성
              </h3>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              {expertise.map((exp) => (
                <div key={exp.id} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
                  <h4 className="font-bold text-stone-900 text-sm mb-2">{exp.title}</h4>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light whitespace-pre-wrap">
                    {exp.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section B: 세무회계 정아만의 서비스 */}
        {services.length > 0 && (
          <div className="space-y-12">
            <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3">
              <Briefcase className="h-5 w-5 text-[#142d54]" />
              <h3 className="text-lg font-serif font-semibold text-stone-900">
                세무회계 정아만의 서비스
              </h3>
            </div>

            <div className="space-y-16">
              {services.map((srv, idx) => {
                // Determine steps data, falling back if srv.steps is missing
                const srvSteps = srv.steps && srv.steps.length > 0 ? srv.steps : (
                  srv.process ? srv.process.map((procText, stepIdx) => {
                    const hasHyphen = procText.includes(' - ');
                    const title = hasHyphen ? procText.split(' - ')[0] : procText.substring(0, 15) + (procText.length > 15 ? '...' : '');
                    const desc = hasHyphen ? procText.split(' - ')[1] : procText;
                    return {
                      title: title,
                      stepLabel: `Step 0${stepIdx + 1}`,
                      description: desc
                    };
                  }) : []
                );

                return (
                  <div key={srv.id} className="space-y-8">
                    {/* Service title and description */}
                    <div>
                      <h4 className="font-serif font-bold text-stone-900 text-lg sm:text-xl leading-tight">
                        {idx + 1}. {srv.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light mt-2 max-w-2xl whitespace-pre-wrap">
                        {srv.description}
                      </p>
                    </div>
                    
                    {/* Detailed step-by-step process timeline */}
                    {srvSteps.length > 0 && (
                      <div className="space-y-1.5 pl-1">
                        {srvSteps.map((step, stepIdx) => (
                          <div key={stepIdx} className="flex gap-4">
                            {/* Dotted timeline column */}
                            <div className="flex flex-col items-center flex-shrink-0">
                              <div className="flex items-center justify-center w-7 h-7 text-stone-800 text-lg select-none">
                                {['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'][stepIdx] || '①'}
                              </div>
                              {stepIdx < srvSteps.length - 1 && (
                                <div className="w-0.5 flex-grow border-l border-dotted border-stone-400 my-1 min-h-[44px]" />
                              )}
                            </div>
                            
                            {/* Step content column */}
                            <div className="pb-6 last:pb-0 pt-0.5">
                              <h5 className="font-bold text-stone-900 text-xs sm:text-sm">
                                {step.title}
                              </h5>
                              <p className="text-[10px] font-mono italic text-stone-500 mt-0.5">
                                {step.stepLabel}
                              </p>
                              <p className="text-stone-700 text-xs sm:text-sm mt-1.5 leading-relaxed font-light max-w-2xl whitespace-pre-wrap">
                                {step.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section C: 세무회계 정아의 세무대리 프로세스 */}
        {processes.length > 0 && (
          <div className="space-y-8">
            <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3">
              <Layers className="h-5 w-5 text-[#142d54]" />
              <h3 className="text-lg font-serif font-semibold text-stone-900">
                세무회계 정아의 세무대리 프로세스
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {processes.map((proc, idx) => (
                <div key={proc.id} className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
                  {proc.categoryNumber && (
                    <span className="text-[10px] font-bold text-stone-400 block font-mono">{proc.categoryNumber}</span>
                  )}
                  <h4 className="font-bold text-stone-900 text-sm mt-0.5 mb-2">{proc.title}</h4>
                  
                  {proc.bullets && proc.bullets.length > 0 ? (
                    <ul className="list-disc pl-4 text-xs sm:text-sm text-stone-600 space-y-1.5 font-light">
                      {proc.bullets.map((bullet, bIdx) => {
                        if (!bullet || !bullet.trim()) return null;
                        return <li key={bIdx}>{bullet}</li>;
                      })}
                    </ul>
                  ) : (
                    proc.description && (
                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-light whitespace-pre-wrap">
                        {proc.description}
                      </p>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
