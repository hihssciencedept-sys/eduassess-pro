import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Filter, Plus, Search, Edit, Copy, Trash2,
  ChevronLeft, ChevronRight
} from "lucide-react";
import type { Question } from "@shared/schema";

export default function QuestionBank() {
  const [filters, setFilters] = useState({
    search: "",
    subjectId: "",
    difficulty: "",
    bloomLevel: "",
    limit: 10,
    offset: 0
  });

  // Convert filters object to query string for proper API call
  const queryString = new URLSearchParams();
  if (filters.search) queryString.set('search', filters.search);
  if (filters.subjectId) queryString.set('subjectId', filters.subjectId);
  if (filters.difficulty) queryString.set('difficulty', filters.difficulty);
  if (filters.bloomLevel) queryString.set('bloomLevel', filters.bloomLevel);
  queryString.set('limit', filters.limit.toString());
  queryString.set('offset', filters.offset.toString());
  
  const { data: questions = [], isLoading } = useQuery<Question[]>({
    queryKey: [`/api/questions?${queryString.toString()}`],
  });

  const { data: subjects = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/subjects"],
  });

  const difficultyColors = {
    easy: "bg-green-100 text-green-800",
    medium: "bg-yellow-100 text-yellow-800", 
    hard: "bg-red-100 text-red-800"
  };

  const bloomColors = {
    recall: "bg-blue-100 text-blue-800",
    understanding: "bg-purple-100 text-purple-800",
    apply: "bg-green-100 text-green-800"
  };

  const handleSearch = (value: string) => {
    setFilters(prev => ({ ...prev, search: value, offset: 0 }));
  };

  const handleFilterChange = (key: string, value: string) => {
    const filterValue = value === "all" ? "" : value;
    setFilters(prev => ({ ...prev, [key]: filterValue, offset: 0 }));
  };

  const nextPage = () => {
    setFilters(prev => ({ ...prev, offset: prev.offset + prev.limit }));
  };

  const prevPage = () => {
    setFilters(prev => ({ ...prev, offset: Math.max(0, prev.offset - prev.limit) }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-xl font-semibold text-gray-900">
              Question Bank Management
            </CardTitle>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <Button variant="outline" data-testid="button-filter">
                <Filter className="w-4 h-4 mr-2" />
                Filter
              </Button>
              <Button className="bg-primary text-white hover:bg-primary/90" data-testid="button-add-question">
                <Plus className="w-4 h-4 mr-2" />
                Add Question
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Search and Filter Bar */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col lg:flex-row lg:items-center space-y-4 lg:space-y-0 lg:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search questions..."
                  className="pl-10"
                  value={filters.search}
                  onChange={(e) => handleSearch(e.target.value)}
                  data-testid="input-search"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={filters.subjectId} onValueChange={(value) => handleFilterChange('subjectId', value)}>
                <SelectTrigger className="w-[180px]" data-testid="select-subject">
                  <SelectValue placeholder="All Subjects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={filters.difficulty} onValueChange={(value) => handleFilterChange('difficulty', value)}>
                <SelectTrigger className="w-[150px]" data-testid="select-difficulty">
                  <SelectValue placeholder="All Difficulties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Difficulties</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filters.bloomLevel} onValueChange={(value) => handleFilterChange('bloomLevel', value)}>
                <SelectTrigger className="w-[150px]" data-testid="select-bloom-level">
                  <SelectValue placeholder="All Bloom Levels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Bloom Levels</SelectItem>
                  <SelectItem value="recall">Recall</SelectItem>
                  <SelectItem value="understanding">Understanding</SelectItem>
                  <SelectItem value="apply">Apply</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Questions Table */}
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 text-center">
              <p className="text-muted">Loading questions...</p>
            </div>
          ) : questions.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-muted">No questions found. Try adjusting your filters or add some questions.</p>
              <Button className="mt-4 bg-primary text-white hover:bg-primary/90" data-testid="button-add-first-question">
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Question
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Question
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tags
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difficulty
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {questions.map((question: Question) => (
                    <tr key={question.id} className="hover:bg-gray-50" data-testid={`row-question-${question.id}`}>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{question.title}</div>
                        <div className="text-xs text-muted mt-1">
                          {question.type.replace('_', ' ')} • {question.points} point{question.points !== 1 ? 's' : ''}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {question.concepts?.map((concept, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {concept}
                            </Badge>
                          ))}
                          <Badge className={`text-xs ${bloomColors[question.bloomLevel as keyof typeof bloomColors] || 'bg-gray-100 text-gray-800'}`}>
                            {question.bloomLevel}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge className={`text-xs ${difficultyColors[question.difficulty as keyof typeof difficultyColors] || 'bg-gray-100 text-gray-800'}`}>
                          {question.difficulty}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">Used {question.usageCount || 0} times</div>
                        <div className="text-xs text-muted">
                          Avg. score: {Math.round(question.averageScore || 0)}%
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-primary hover:text-primary/80"
                            data-testid={`button-edit-${question.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-gray-400 hover:text-gray-600"
                            data-testid={`button-copy-${question.id}`}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-400 hover:text-red-600"
                            data-testid={`button-delete-${question.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {questions.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-muted" data-testid="text-pagination-info">
                Showing {filters.offset + 1} to {Math.min(filters.offset + filters.limit, filters.offset + questions.length)} of {questions.length} questions
              </div>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={prevPage}
                  disabled={filters.offset === 0}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={nextPage}
                  disabled={questions.length < filters.limit}
                  data-testid="button-next-page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
