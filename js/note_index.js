(function(){
  'use strict'
  angular.module('angularDemo', ['ngMaterial']); //initialize module

  //can reference model instead of creating a global variable
  angular.module('angularDemo').controller('angularController',
                                           ['$scope','NoteDataService', function($scope, NoteDataService) {

    $scope.Notes = notes; //use $scope to expose to the view

    //create checkbox filters on the fly with dynamic data
    var filters = [];
    _.each(notes, function(note) {
      _.each(note.properties, function(property) {
        var existingFilter = _.findWhere(filters, { name: property.name });

        if (existingFilter) {
          var existingOption = _.findWhere(existingFilter.options, { value: property.value });
          if (existingOption) {
            existingOption.count += 1;
          } else {
            existingFilter.options.push({ value: property.value, count: 1 });
          }
        } else {
          var filter = {};
          filter.name = property.name;
          filter.options = [];
          filter.options.push({ value: property.value, count: 1 });
          filters.push(filter);
        }
      });
    });
    $scope.Filters = filters;

    this.toggleAll = function($event, includeAll) {
      _.each(filters, function(filterCategory) {
        _.each(filterCategory.options, function(option) {
          option.IsIncluded = includeAll;
        });
      });
    };
  }]);

  angular.module('angularDemo').filter('dynamicFilter', function () {
    return function (notes, filterCategories, scope) {
      var filtered = [];

      var noteFilters = _.filter(filterCategories, function(fc) {
        return  _.any(fc.options, { 'IsIncluded': true });
      });

      _.each(notes, function(note) {
        var includeNote = false;
        if (noteFilters.length == 0){
          includeNote = true;
        }
        _.each(noteFilters, function(filter) {
            var props = _.filter(note.properties, { 'name': filter.name });
            if (_.any(props, function(prop) {
              return _.any(filter.options, {
                'value': prop.value, 'IsIncluded': true
              });
               }))
            {
              includeNote = true;
            }
        });
        if (includeNote) {
          filtered.push(note);
        }
      });
      return filtered;
    };
  });

  angular.module('angularDemo').service('NoteDataService', function() {
    var service = {};
    return service;
  });

})();
